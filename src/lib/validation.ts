export function validateEmail(email: string): string | null {
  const value = email.trim();
  if (!value) return "Email address is required.";
  if (value.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) {
    return "Enter a valid email address, for example name@example.com.";
  }
  return null;
}

export function validatePassword(password: string): string | null {
  if (!password) return "Password is required.";
  if (password.length < 8) return "Password must be at least 8 characters long.";
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    return "Password must include at least one letter and one number.";
  }
  return null;
}

export function validateListName(name: string): string | null {
  const value = name.trim();
  if (!value) return "List name is required.";
  if (value.length > 100) return "List name must be 100 characters or fewer.";
  return null;
}

export function validateTaskTitle(title: string): string | null {
  const value = title.trim();
  if (!value) return "Task description is required.";
  if (value.length > 300) return "Task must be 300 characters or fewer.";
  return null;
}
