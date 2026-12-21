"""Tests for reading the model's markdown answer and filtering it while it streams."""
import pytest

from answer_format import MAX_NEXT_CHARS, StreamGate, read_answer


def test_the_next_line_becomes_the_button_not_part_of_the_answer():
    answer = read_answer("He did.\n### Results\n- **44%** top-1\nNext: What tools did he use?", "q")
    assert answer.text == "He did.\n### Results\n- **44%** top-1"
    assert answer.next_question == "What tools did he use?"


@pytest.mark.parametrize("line", ["**Next:** Who won?", "Next question: Who won?", "next: **Who won?**", "_Next_: Who won?"])
def test_next_line_is_found_however_it_is_marked(line):
    assert read_answer(f"He did.\n{line}", "q").next_question == "Who won?"


def test_any_heading_style_becomes_one_style():
    text = read_answer("He did.\n## Results\n- a\n**Tools:**\n- b\n#### Where", "q").text
    assert text.splitlines()[1:] == ["### Results", "- a", "### Tools", "- b", "### Where"]


def test_an_answer_label_is_dropped():
    assert read_answer("Answer: He did.", "q").text == "He did."


def test_next_questions_the_button_should_not_ask_are_dropped():
    for bad in ["Would you like more details?", "What did he build", "Who " + "x" * MAX_NEXT_CHARS + "?"]:
        assert read_answer(f"He did.\nNext: {bad}", "q").next_question == ""
    assert read_answer("He did.\nNext: Who won?", "who won? ").next_question == ""


def test_nothing_usable_returns_none():
    assert read_answer("  ", "q") is None
    assert read_answer("Next: Who won?", "q") is None


def stream(text, size):
    gate = StreamGate()
    return "".join(gate.feed(text[i:i + size]) for i in range(0, len(text), size))


@pytest.mark.parametrize("size", [1, 2, 5, 50])
def test_streamed_text_arrives_whole_without_the_next_line(size):
    text = "He did.\n### Results\n- **44%** top-1\nNext: What tools did he use?"
    assert stream(text, size) == "He did.\n### Results\n- **44%** top-1\n"


def test_a_line_that_only_starts_like_next_is_still_shown():
    assert stream("Nextdoor neighbors helped.\nNext, he trained it.\n", 1) == "Nextdoor neighbors helped.\nNext, he trained it.\n"


def test_ordinary_lines_stream_before_they_end():
    gate = StreamGate()
    assert gate.feed("Justin built") == "Justin built"
    assert gate.feed(" nine agents") == " nine agents"


@pytest.mark.parametrize("size", [1, 3, 80])
def test_inline_suggestion_is_hidden_during_streaming_and_becomes_a_button(size):
    text = "Justin used Python. Next: What did he build?"
    assert stream(text, size) == "Justin used Python."
    assert read_answer(text, "q") == ("Justin used Python.", "What did he build?")
    ordinary = "He won. Next came the finals."
    assert stream(ordinary, size) == ordinary
