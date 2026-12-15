// Reads a setting from the environment. Stops with a CLEAR message if it's missing,
// instead of a vague "undefined" error somewhere deep in a test.
function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(
      `Missing environment variable ${name}. Copy .env.example to .env and fill it in.`,
    );
  }
  return value;
}

export const env = {
  restfulBooker: {
    baseUrl: required('RB_BASE_URL'),
    username: required('RB_USERNAME'),
    password: required('RB_PASSWORD'),
  },
  toolshop: {
    baseUrl: required('TS_BASE_URL'),
    admin: { email: required('TS_ADMIN_EMAIL'), password: required('TS_ADMIN_PASSWORD') },
    customer: { email: required('TS_CUSTOMER_EMAIL'), password: required('TS_CUSTOMER_PASSWORD') },
  },
};
