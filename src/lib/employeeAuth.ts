// Employee Auth Utilities (localStorage-based prototype)

export interface EmployeeUser {
  id: string;
  name: string;
  email: string;
  role: string;
  doj: string;
  avatar?: string;
  phone?: string;
}

export interface ActivityLogEntry {
  id: string;
  timestamp: string;
  actionType: string;
  object: string;
  status: "success" | "failed" | "pending";
  employeeId: string;
  category?: string;
  oldValue?: string;
  newValue?: string;
}

const EMPLOYEE_AUTH_KEY = "employeeAuth";
const EMPLOYEE_ROLE_KEY = "employeeRole";
const ACTIVITY_LOG_KEY = "employeeActivityLog";

export const getEmployeeAuth = (): EmployeeUser | null => {
  const data = localStorage.getItem(EMPLOYEE_AUTH_KEY);
  return data ? JSON.parse(data) : null;
};

export const setEmployeeAuth = (user: EmployeeUser) => {
  localStorage.setItem(EMPLOYEE_AUTH_KEY, JSON.stringify(user));
};

export const clearEmployeeAuth = () => {
  localStorage.removeItem(EMPLOYEE_AUTH_KEY);
  localStorage.removeItem(EMPLOYEE_ROLE_KEY);
};

export const isEmployeeAuthenticated = (): boolean => {
  return !!localStorage.getItem(EMPLOYEE_AUTH_KEY);
};

export const getEmployeeRole = (): string | null => {
  return localStorage.getItem(EMPLOYEE_ROLE_KEY);
};

export const setEmployeeRole = (role: string) => {
  localStorage.setItem(EMPLOYEE_ROLE_KEY, role);
};

export const logEmployeeAction = (
  actionType: string,
  object: string,
  status: "success" | "failed" | "pending" = "success",
  extra?: { category?: string; oldValue?: string; newValue?: string }
) => {
  const auth = getEmployeeAuth();
  const entry: ActivityLogEntry = {
    id: crypto.randomUUID(),
    timestamp: new Date().toISOString(),
    actionType,
    object,
    status,
    employeeId: auth?.id || "unknown",
    category: extra?.category,
    oldValue: extra?.oldValue,
    newValue: extra?.newValue,
  };
  const logs = getActivityLogs();
  logs.unshift(entry);
  // keep only last 500 entries
  localStorage.setItem(ACTIVITY_LOG_KEY, JSON.stringify(logs.slice(0, 500)));
};

export const getActivityLogs = (): ActivityLogEntry[] => {
  const data = localStorage.getItem(ACTIVITY_LOG_KEY);
  return data ? JSON.parse(data) : [];
};

// Low-value action types to filter out
const LOW_VALUE_ACTIONS = [
  "login", "role selection", "navigation", "page view",
  "user logged in", "role selection made", "navigation clicked",
  "page viewed", "session started",
];

export const getHighValueActivityLogs = (): ActivityLogEntry[] => {
  const logs = getActivityLogs();
  return logs.filter(l => {
    const action = l.actionType.toLowerCase();
    const category = (l.category || "").toLowerCase();
    return !LOW_VALUE_ACTIONS.some(lv => action.includes(lv) || category.includes(lv));
  });
};
