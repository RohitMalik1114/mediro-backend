import nodemailer from 'nodemailer'

const sendEmailOtp = async (to, otp) => {
  const transporter = nodemailer.createTransport({
    service: 'gmail',
    host: 'smtp.gmail.com',
    port: 465,
    secure: true, // IMPORTANT
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS
    },
    tls: {
      rejectUnauthorized: false // 🔥 THIS FIXES THE ERROR
    }
  })

  const mailOptions = {
    from: `"Mediro Support" <${process.env.EMAIL_USER}>`,
    to,
    subject: 'Your Mediro Login OTP',
    html: `
      <div style="font-family: Arial; padding: 20px">
        <h2>Mediro OTP Verification</h2>
        <p>Your OTP is:</p>
        <h1 style="letter-spacing: 4px">${otp}</h1>
        <p>This OTP is valid for 5 minutes.</p>
      </div>
    `
  }

  await transporter.sendMail(mailOptions)
}

export default sendEmailOtp
