// Login credentials are read from .env (see .env.example) - nothing is hardcoded here.
// Keys keep the same shape the specs already use: credentials.userone_credentials.userName, etc.

function requireEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`Missing ${name} - set it in .env (see .env.example)`);
  }
  return value;
}

function login(prefix: string) {
  return {
    company: requireEnv(`${prefix}_COMPANY`),
    userName: requireEnv(`${prefix}_USERNAME`),
    password: requireEnv(`${prefix}_PASSWORD`),
  };
}

const credentials = {
  super_admin_credentials: login('SUPER_ADMIN'),
  userone_credentials: login('USER1'),
  usertwo_credentials: login('USER2'),
};

export default credentials;
