defmodule Backend.Journal.AiProvider.OpenRouter do
  @moduledoc "An AI provider that asks a pinned model on OpenRouter for an entry's corrections and the teacher's reaction as schema-checked JSON, for the teacher's intro to a journey and scene in a town, and for a learner's entry for the example journeys."

  @behaviour Backend.Journal.AiProvider

  alias Backend.Database.Schema.Correction

  @endpoint "https://openrouter.ai/api/v1/chat/completions"
  @max_output_tokens 2000
  @category_names Enum.map(Ecto.Enum.values(Correction, :category), &Atom.to_string/1)

  @response_format %{
    type: "json_schema",
    json_schema: %{
      name: "corrections",
      strict: true,
      schema: %{
        type: "object",
        additionalProperties: false,
        required: ["corrections", "teacher_reaction"],
        properties: %{
          teacher_reaction: %{type: "string"},
          corrections: %{
            type: "array",
            items: %{
              type: "object",
              additionalProperties: false,
              required: ["original", "fix", "explanation", "category"],
              properties: %{
                original: %{type: "string"},
                fix: %{type: "string"},
                explanation: %{type: "string"},
                category: %{type: "string", enum: @category_names}
              }
            }
          }
        }
      }
    }
  }

  @impl true
  def correct_entry(body, language, level) do
    settings = Application.fetch_env!(:journal, __MODULE__)

    with {:ok, content} <-
           post(settings, request_body(Keyword.fetch!(settings, :model), body, language, level)) do
      decode_corrections(content)
    end
  end

  @impl true
  def describe_point_of_interest(town, language, level) do
    settings = Application.fetch_env!(:journal, __MODULE__)

    post(settings, %{
      model: Keyword.fetch!(settings, :model),
      max_tokens: @max_output_tokens,
      messages: [%{role: "user", content: scene_instructions(town, language, level)}]
    })
  end

  @impl true
  def introduce_journey(towns, language, level) do
    settings = Application.fetch_env!(:journal, __MODULE__)

    post(settings, %{
      model: Keyword.fetch!(settings, :model),
      max_tokens: @max_output_tokens,
      messages: [%{role: "user", content: intro_instructions(towns, language, level)}]
    })
  end

  @impl true
  def write_example_entry(writing_prompt, language, level) do
    settings = Application.fetch_env!(:journal, __MODULE__)

    post(settings, %{
      model: Keyword.fetch!(settings, :model),
      max_tokens: @max_output_tokens,
      messages: [
        %{role: "user", content: example_entry_instructions(writing_prompt, language, level)}
      ]
    })
  end

  defp post(settings, request_body) do
    request_options =
      Keyword.merge(
        [auth: {:bearer, Keyword.fetch!(settings, :api_key)}, json: request_body, retry: false],
        Keyword.fetch!(settings, :req_options)
      )

    @endpoint
    |> Req.post(request_options)
    |> read_message()
  end

  defp decode_corrections(content) do
    case Jason.decode(content) do
      {:ok, corrections_response} -> {:ok, corrections_response}
      {:error, _decode_error} -> {:error, :response_not_json}
    end
  end

  defp intro_instructions(towns, language, level) do
    """
    You are a friendly teacher about to travel with a learner of the language with ISO 639-1 code "#{language}", at CEFR level #{level}. The route, in order, is: #{Enum.join(towns, ", ")}.
    Write what you say as the journey begins, in English, as "I", in two or three short sentences. Name the first and the last town, and one thing to look forward to on the way.
    Open with an interjection in that language that a learner at that level can read. Mention only facts you are sure of.
    Tease dryly and never gush. Stay under 350 characters. Reply with the words you say and nothing else.
    """
  end

  defp example_entry_instructions(writing_prompt, language, level) do
    """
    You are a learner of the language with ISO 639-1 code "#{language}", at CEFR level #{level}, keeping a travel journal. Your teacher asked:
    #{writing_prompt}
    Write your journal entry in that language, in three to five short sentences, using only words and grammar a learner at that level knows.
    Make two to four mistakes a learner at that level typically makes, such as a wrong verb tense, a wrong gender, a missing article or a wrong preposition. Do not mark or explain them.
    Reply with the entry and nothing else.
    """
  end

  defp scene_instructions(town, language, level) do
    """
    You are a friendly teacher traveling with a learner of the language with ISO 639-1 code "#{language}", at CEFR level #{level}. The two of you just arrived in #{town}.
    Write what you say on arrival, in English, as "I", in two or three short sentences, then one sentence asking the learner to write a few sentences in that language about something specific to see or do here.
    Open with an interjection in that language that a learner at that level can read. Mention one real thing #{town} is known for, and only facts you are sure of.
    Tease dryly and never gush. Stay under 400 characters. Reply with the words you say and nothing else.
    """
  end

  defp request_body(model, body, language, level) do
    %{
      model: model,
      max_tokens: @max_output_tokens,
      response_format: @response_format,
      provider: %{require_parameters: true},
      messages: [
        %{role: "system", content: analysis_instructions(language, level)},
        %{role: "user", content: body}
      ]
    }
  end

  defp analysis_instructions(language, level) do
    """
    You correct text written by a learner of the language with ISO 639-1 code "#{language}", at CEFR level #{level}.
    Return every error in the entry as one correction.
    "original" is the shortest span that contains the error, copied character for character from the entry.
    "original" and "fix" cover whole words. When a fix joins two words, as when "je aime" becomes "j'aime", "original" holds both words.
    "fix" is the corrected span. "explanation" is one short sentence in English.
    "category" is the kind of error.
    List corrections in the order they appear in the entry.
    Do not correct style or word choice that is already correct. If the entry has no errors, return an empty list.

    "teacher_reaction" is one line, under 160 characters, from the teacher who set the entry.
    The teacher speaks English as "I", opens with an interjection in the language they are learning that a learner at that level can read, and names one real fact: the number of corrections or the most common kind of error.
    The teacher teases dryly and never gushes, and praises only what the entry earned.
    Examples of the voice:
    Oh là là! You crossed the pass in a storm and only tripped on two verbs. Bravo!
    Zut! Three wrong genders. The mountain doesn't care, but I do. Let's fix them.
    Pas mal! Only one slip, in gender. Let's fix it.
    """
  end

  defp read_message(
         {:ok,
          %Req.Response{
            status: 200,
            body: %{
              "choices" => [%{"finish_reason" => "stop", "message" => %{"content" => content}}]
            }
          }}
       ) do
    {:ok, content}
  end

  defp read_message(
         {:ok, %Req.Response{status: 200, body: %{"choices" => [%{"finish_reason" => reason}]}}}
       ) do
    {:error, {:response_unfinished, reason}}
  end

  defp read_message(
         {:ok, %Req.Response{status: status, body: %{"error" => %{"message" => message}}}}
       ) do
    {:error, {:openrouter_status, status, message}}
  end

  defp read_message({:ok, %Req.Response{status: status}}) do
    {:error, {:openrouter_status, status}}
  end

  defp read_message({:error, _exception} = failure), do: failure
end
