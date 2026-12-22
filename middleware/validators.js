/**
 * Server-side validation and formatting helpers.
 */

const ANIMAL_TYPES = ['Cow', 'Buffalo', 'Goat', 'Sheep', 'Poultry', 'Other'];
const GENDERS = ['Male', 'Female', 'Unknown'];
const HEALTH_STATUSES = ['Healthy', 'Sick', 'Under Treatment', 'Recovered'];

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function isValidEmail(email) {
  if (!isNonEmptyString(email)) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

function isValidPhone(phone) {
  if (!isNonEmptyString(phone)) return false;
  const digits = phone.replace(/[\s\-+()]/g, '');
  return /^\d{7,15}$/.test(digits);
}

function isValidDate(dateStr) {
  if (!isNonEmptyString(dateStr)) return false;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr.trim())) return false;
  const d = new Date(`${dateStr.trim()}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return false;
  return d.toISOString().slice(0, 10) === dateStr.trim();
}

function sanitizePositiveInt(val) {
  const num = Number(val);
  if (!Number.isInteger(num) || num <= 0) return null;
  return num;
}

function cleanString(val, maxLen = 255) {
  if (val === undefined || val === null) return '';
  return String(val).trim().slice(0, maxLen);
}

function cleanNullableString(val, maxLen = 2000) {
  if (val === undefined || val === null) return null;
  const trimmed = String(val).trim();
  return trimmed.length > 0 ? trimmed.slice(0, maxLen) : null;
}

function todayISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Dynamically calculates vaccination status based on current date,
 * vaccination_date, next_due_date, and whether the reminder was completed.
 */
function calculateVaccinationStatus(record, referenceDate = todayISO()) {
  if (record.is_reminder_completed) {
    return 'Completed';
  }
  if (record.next_due_date) {
    if (record.next_due_date < referenceDate) {
      return 'Overdue';
    }
    return 'Upcoming';
  }
  if (record.vaccination_date && record.vaccination_date > referenceDate) {
    return 'Upcoming';
  }
  return 'Completed';
}

/**
 * Calculates human-readable age from date of birth (YYYY-MM-DD).
 */
function calculateAgeFromDOB(dobStr) {
  if (!isValidDate(dobStr)) return null;
  const dob = new Date(`${dobStr}T00:00:00`);
  const now = new Date();
  if (dob > now) return null;

  let years = now.getFullYear() - dob.getFullYear();
  let months = now.getMonth() - dob.getMonth();
  let days = now.getDate() - dob.getDate();

  if (days < 0) {
    months -= 1;
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }

  if (years > 0 && months > 0) return `${years} yr${years > 1 ? 's' : ''} ${months} mo${months > 1 ? 's' : ''}`;
  if (years > 0) return `${years} yr${years > 1 ? 's' : ''}`;
  if (months > 0) return `${months} mo${months > 1 ? 's' : ''}`;
  const diffDays = Math.max(0, Math.floor((now - dob) / (1000 * 60 * 60 * 24)));
  return `${diffDays} day${diffDays !== 1 ? 's' : ''}`;
}

/**
 * Escapes a single cell for CSV export and neutralizes spreadsheet formula injection.
 */
function escapeCsvCell(value) {
  if (value === null || value === undefined) return '';
  let str = String(value);
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\r\n]/.test(str)) {
    str = `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

module.exports = {
  ANIMAL_TYPES,
  GENDERS,
  HEALTH_STATUSES,
  isNonEmptyString,
  isValidEmail,
  isValidPhone,
  isValidDate,
  sanitizePositiveInt,
  cleanString,
  cleanNullableString,
  todayISO,
  calculateVaccinationStatus,
  calculateAgeFromDOB,
  escapeCsvCell
};
