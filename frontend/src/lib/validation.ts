const ALLOWED_DOMAINS = ["gmail.com", "devflow.io"];

// Each check returns an error message, or "" if the value is fine.
export function checkEmail(email: string, restrictDomain = false): string {
  const value = email.trim().toLowerCase();
  if (!/^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/.test(value)) {
    return "Enter a valid email, like name@gmail.com.";
  }
  if (restrictDomain && !ALLOWED_DOMAINS.includes(value.split("@")[1])) {
    return "Use a @gmail.com or @devflow.io email.";
  }
  return "";
}

export function checkName(name: string): string {
  return /^\p{L}[\p{L}\p{M} .'-]{1,49}$/u.test(name.trim())
    ? ""
    : "Name must be 2 to 50 characters, using letters only.";
}

export function checkPassword(password: string): string {
  return password.length >= 8 && /[a-z]/i.test(password) && /\d/.test(password)
    ? ""
    : "Password needs 8+ characters, with a letter and a number.";
}