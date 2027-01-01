import { createTransport } from 'nodemailer';

/** Settings are read when used, after the .env file has been loaded. */
export const mailConfigured = () => !!process.env.SMTP_HOST;

export async function sendInvitation(to: string, name: string | undefined, username: string, password: string, mustChange: boolean) {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, MAIL_FROM, CORS_ORIGIN } = process.env;
  const port = Number(SMTP_PORT) || 587;
  const url = `${CORS_ORIGIN || 'http://localhost:3000'}/auth/login`;
  await createTransport({
    host: SMTP_HOST,
    port,
    secure: port === 465,
    auth: SMTP_USER ? { user: SMTP_USER, pass: SMTP_PASS } : undefined,
    // An unreachable server should fail the request, not hang it.
    connectionTimeout: 10_000,
    socketTimeout: 20_000,
  }).sendMail({
    from: MAIL_FROM || SMTP_USER,
    to,
    subject: 'Your HRMS account',
    text: [
      `Hello ${name || username},`,
      '',
      'Here are your sign-in details.',
      '',
      `Sign in: ${url}`,
      `Username: ${username}`,
      `${mustChange ? 'Temporary password' : 'Password'}: ${password}`,
      '',
      mustChange ? 'You will be asked to choose a new password when you first sign in.' : 'You can change your password after signing in.',
    ].join('\n'),
  });
}
