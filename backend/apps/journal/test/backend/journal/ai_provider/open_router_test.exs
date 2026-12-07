defmodule Backend.Journal.AiProvider.OpenRouterTest do
  use ExUnit.Case, async: true

  alias Backend.Journal.AiProvider.OpenRouter

  defp reply_with_content(content) do
    Req.Test.stub(OpenRouter, fn conn ->
      Req.Test.json(conn, %{
        "choices" => [%{"finish_reason" => "stop", "message" => %{"content" => content}}]
      })
    end)
  end

  test "decodes the model's JSON content into the corrections response" do
    corrections_response = %{
      "teacher_reaction" => "Zut! One wrong gender. Let's fix it.",
      "corrections" => [
        %{
          "original" => "le maison",
          "fix" => "la maison",
          "explanation" => "Maison is feminine, so it takes la.",
          "category" => "gender"
        }
      ]
    }

    reply_with_content(Jason.encode!(corrections_response))

    assert OpenRouter.correct_entry("Je vois le maison.", "fr", "A1") ==
             {:ok, corrections_response}
  end

  test "returns response_not_json when the model's content is not JSON" do
    reply_with_content("Here are your corrections: le maison should be la maison.")

    assert OpenRouter.correct_entry("Je vois le maison.", "fr", "A1") ==
             {:error, :response_not_json}
  end
end
