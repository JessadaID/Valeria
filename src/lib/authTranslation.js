const errorMap = {
  "User already registered": "อีเมลนี้ถูกใช้งานลงทะเบียนเรียบร้อยแล้ว",
  "Password should be at least 6 characters": "รหัสผ่านต้องมีความยาวอย่างน้อย 6 ตัวอักษร",
  "Signup requires a valid email": "กรุณากรอกรูปแบบอีเมลที่ถูกต้อง",
  "Unable to validate email address: invalid format": "รูปแบบอีเมลไม่ถูกต้อง",
  "Invalid login credentials": "อีเมลหรือรหัสผ่านไม่ถูกต้อง",
  "Email not confirmed": "กรุณายืนยันอีเมลของคุณในกล่องข้อความก่อนเข้าสู่ระบบ",
  "Email rate limit exceeded": "ส่งคำขอมากเกินไป กรุณารออีกสักครู่แล้วลองใหม่อีกครั้ง",
  "Invalid Grant": "อีเมลหรือรหัสผ่านไม่ถูกต้อง",
  "Invalid email or password": "อีเมลหรือรหัสผ่านไม่ถูกต้อง"
};

/**
 * Translates English Supabase Auth error messages into user-friendly Thai messages.
 * @param {string} errMsg
 * @returns {string}
 */
export function translateAuthError(errMsg) {
  if (!errMsg) return "เกิดข้อผิดพลาดที่ไม่รู้จัก";

  const msgLower = errMsg.toLowerCase();
  for (const [key, value] of Object.entries(errorMap)) {
    if (msgLower.includes(key.toLowerCase())) {
      return value;
    }
  }

  if (msgLower.includes("rate limit")) {
    return "คุณส่งคำขอถี่เกินไป กรุณารออีกสักครู่";
  }
  if (msgLower.includes("invalid") && msgLower.includes("credentials")) {
    return "อีเมลหรือรหัสผ่านไม่ถูกต้อง";
  }
  if (msgLower.includes("already registered") || msgLower.includes("already exists")) {
    return "อีเมลนี้ถูกใช้งานแล้ว";
  }
  if (msgLower.includes("not confirmed") || msgLower.includes("confirm your email")) {
    return "กรุณายืนยันอีเมลของคุณก่อนเข้าสู่ระบบ";
  }

  return errMsg;
}
