from app.modules.users.policy import signup_problem


def test_other_domains_are_rejected():
    assert signup_problem("a@yahoo.com", "developer")


