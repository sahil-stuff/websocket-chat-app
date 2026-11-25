/**
 * OTP Delivery Service
 * 
 * Multi-channel free OTP dispatcher supporting Resend API, Gmail SMTP (nodemailer), Ethereal Live Email, Socket, and Console Logger.
 */

const { Resend } = require('resend');
const nodemailer = require('nodemailer');

// 1. Resend API Client
let resendClient = null;
const resendApiKey = process.env.RESEND_API_KEY;
if (resendApiKey) {
    try {
        resendClient = new Resend(resendApiKey.trim());
        console.log('[OTP Delivery] Resend Email Service initialized.');
    } catch (err) {
        console.warn('[OTP Delivery] Resend initialization warning:', err.message);
    }
}

// 2. Dynamic Gmail / Custom SMTP Transporter Getter
const getGmailTransporter = () => {
    const emailUser = (process.env.EMAIL_USER || process.env.SMTP_USER || '').trim().replace(/^["']|["']$/g, '');
    const emailPass = (process.env.EMAIL_PASSWORD || process.env.SMTP_PASS || '').trim().replace(/^["']|["']$/g, '');
    if (!emailUser || !emailPass) return null;

    try {
        const transporter = nodemailer.createTransport({
            service: 'gmail',
            auth: {
                user: emailUser,
                pass: emailPass
            },
            connectionTimeout: 5000,
            greetingTimeout: 5000,
            socketTimeout: 8000
        });
        return { user: emailUser, transporter };
    } catch (err) {
        console.warn('[OTP Delivery] Gmail SMTP Transporter creation warning:', err.message);
        return null;
    }
};

// 3. Dynamic Ethereal Transporter Cache for development delivery fallback
let etherealTransporter = null;
const getEtherealTransporter = async () => {
    if (etherealTransporter) return etherealTransporter;
    try {
        const testAccount = await nodemailer.createTestAccount();
        etherealTransporter = nodemailer.createTransport({
            host: testAccount.smtp.host,
            port: testAccount.smtp.port,
            secure: testAccount.smtp.secure,
            auth: {
                user: testAccount.user,
                pass: testAccount.pass
            }
        });
        console.log('[OTP Delivery] Ethereal Live Test Email Transporter created:', testAccount.user);
        return etherealTransporter;
    } catch (err) {
        console.warn('[OTP Delivery] Failed to create Ethereal test account:', err.message);
        return null;
    }
};

/**
 * Check whether console OTP logging is explicitly enabled for staging.
 * Requires BOTH APP_ENV === 'staging' AND ENABLE_CONSOLE_OTP_LOGGING === 'true'.
 * Production and unconfigured environments always return false.
 * @returns {boolean}
 */
const isConsoleOtpLoggingEnabled = () => {
    const appEnv = (process.env.APP_ENV || '').trim().toLowerCase();
    const allowConsoleOtp = (process.env.ENABLE_CONSOLE_OTP_LOGGING || '').trim().toLowerCase();
    return appEnv === 'staging' && allowConsoleOtp === 'true';
};

/**
 * Dispatch OTP code via requested channel (email, socket, console)
 * @param {Object} params
 * @param {string} params.target - Email address, User ID, or Phone Number
 * @param {string} params.code - Raw 6-digit OTP string
 * @param {string} [params.type='email'] - Delivery channel type: 'email' | 'socket' | 'phone'
 * @param {string} [params.userName='User'] - Recipient name
 * @returns {Promise<{ success: boolean, channel: string, message: string, previewUrl?: string }>}
 */
exports.dispatchOtp = async ({ target, code, type = 'email', userName = 'User' }) => {
    // 1. Server Console Debugger (Strictly gated for explicitly enabled staging only)
    let consoleOtpLogged = false;
    if (isConsoleOtpLoggingEnabled()) {
        console.log(`\n==================================================`);
        console.log(`🔑 [OTP ENGINE] Generated 6-Digit Test Code`);
        console.log(`👉 CODE: [ ${code} ] | Channel: ${type} | Valid for 5 Mins`);
        console.log(`==================================================\n`);
        consoleOtpLogged = true;
    }

    const htmlTemplate = `
        <div style="font-family: Arial, sans-serif; background-color: #0f172a; color: #ffffff; padding: 24px; border-radius: 12px; max-width: 480px; margin: 0 auto;">
            <h2 style="color: #3b82f6; margin-bottom: 12px;">Verification Code</h2>
            <p style="color: #94a3b8; font-size: 14px; margin-bottom: 20px;">Hi ${userName}, use the 6-digit code below to complete your verification or login:</p>
            <div style="background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.12); padding: 18px; text-align: center; border-radius: 8px; font-size: 28px; font-weight: bold; letter-spacing: 6px; color: #60a5fa; margin-bottom: 20px;">
                ${code}
            </div>
            <p style="color: #64748b; font-size: 12px;">This code expires in 5 minutes. If you did not request this code, please ignore this email.</p>
        </div>
    `;

    // 2. Email Delivery Channel
    if (type === 'email' || target.includes('@')) {
        // Attempt Gmail SMTP Transporter first (if configured in .env)
        const gmailConfig = getGmailTransporter();
        if (gmailConfig) {
            try {
                await gmailConfig.transporter.sendMail({
                    from: `"WebSocket App" <${gmailConfig.user}>`,
                    to: target.trim(),
                    subject: `${code} is your Verification Code`,
                    html: htmlTemplate
                });
                console.log(`[OTP Delivery] Sent email via Gmail SMTP`);
                return { success: true, channel: 'gmail_smtp', message: `Verification code sent.` };
            } catch (gmailErr) {
                console.warn(`[OTP Delivery] Gmail SMTP error (${gmailConfig.user}):`, gmailErr.message);
            }
        }

        // Attempt Resend API
        if (resendClient) {
            try {
                const fromEmail = process.env.RESEND_FROM || 'onboarding@resend.dev';
                const result = await resendClient.emails.send({
                    from: `WebSocket App <${fromEmail}>`,
                    to: [target.trim()],
                    subject: `${code} is your Verification Code`,
                    html: htmlTemplate
                });

                if (result && !result.error) {
                    console.log(`[OTP Delivery] Sent email via Resend (ID: ${result.data?.id})`);
                    return { success: true, channel: 'resend_email', message: `Verification code sent.` };
                } else if (result && result.error) {
                    console.warn(`[OTP Delivery] Resend Notice (${result.error.statusCode}):`, result.error.message);
                }
            } catch (resendErr) {
                console.warn(`[OTP Delivery] Resend Error:`, resendErr.message);
            }
        }

        // If staging console OTP logging was explicitly enabled and logged, skip Ethereal SMTP
        if (consoleOtpLogged) {
            return {
                success: true,
                channel: 'console_sandbox',
                message: 'Test OTP generated and logged to staging server console.'
            };
        }

        // Fallback to Nodemailer Ethereal Live Test Mailer
        try {
            const transporter = await getEtherealTransporter();
            if (transporter) {
                const info = await transporter.sendMail({
                    from: '"WebSocket App" <noreply@websocket-app.com>',
                    to: target.trim(),
                    subject: `${code} is your Verification Code`,
                    html: htmlTemplate
                });

                const previewUrl = nodemailer.getTestMessageUrl(info);

                return {
                    success: true,
                    channel: 'ethereal_email',
                    previewUrl: previewUrl || undefined,
                    message: `OTP sent! View live test email online at: ${previewUrl}`
                };
            }
        } catch (etherealErr) {
            console.warn('[OTP Delivery] Ethereal delivery error:', etherealErr.message);
        }

        return {
            success: false,
            channel: 'none',
            message: 'Failed to deliver verification code. Please try again later.'
        };
    }

    // 3. Socket Channel
    if (global.io && type === 'socket') {
        global.io.to(`user:${target}`).emit('otp:received', {
            code,
            message: 'Your verification OTP code',
            expiresInSeconds: 300
        });
        return { success: true, channel: 'socket', message: 'OTP dispatched via in-app notification' };
    }

    if (consoleOtpLogged) {
        return {
            success: true,
            channel: 'console_sandbox',
            message: 'Test OTP generated and logged to staging server console.'
        };
    }

    return {
        success: false,
        channel: 'none',
        message: 'Failed to deliver verification code. No delivery channel available.'
    };
};
