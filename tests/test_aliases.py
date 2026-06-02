from ingest.aliases import split_parenthetical

def test_splits_latin_and_arabic():
    assert split_parenthetical("Abdelali Abou Dher (عبد العالي ابو ذر)") == \
        ["Abdelali Abou Dher", "عبد العالي ابو ذر"]

def test_no_parenthetical_returns_single():
    assert split_parenthetical("Osama Bin Laden") == ["Osama Bin Laden"]

def test_empty_safe():
    assert split_parenthetical("") == []
