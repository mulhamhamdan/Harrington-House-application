module.exports = async function(req) {
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  };

  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  try {
    const body = await req.json();
    const { formType, data } = body;

    // We will send to this email address
    const TO_EMAIL = 'info@theharrington.org';
    // The "From" email should be the default Resend testing email or your verified domain
    const FROM_EMAIL = 'onboarding@resend.dev'; 

    let subject = `New Submission: ${formType}`;
    
    // Capitalize the first letter of keys
    const formatKey = (key) => key.charAt(0).toUpperCase() + key.slice(1).replace(/([A-Z])/g, ' $1');

    let rows = '';
    for (const [key, value] of Object.entries(data)) {
      const displayValue = typeof value === 'boolean' ? (value ? 'Yes' : 'No') : (value || 'N/A');
      rows += `
        <tr>
          <td style="padding: 12px 15px; border-bottom: 1px solid #e2e8f0; font-weight: bold; color: #1e293b; width: 30%;">${formatKey(key)}</td>
          <td style="padding: 12px 15px; border-bottom: 1px solid #e2e8f0; color: #475569;">${displayValue}</td>
        </tr>
      `;
    }

    let htmlContent = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);">
        <div style="background-color: #0F172A; padding: 20px; text-align: center; border-bottom: 4px solid #D4AF37;">
          <h1 style="color: #ffffff; margin: 0; font-size: 20px; letter-spacing: 0.5px;">Harrington House</h1>
          <p style="color: #D4AF37; margin: 5px 0 0 0; font-size: 14px; text-transform: uppercase; letter-spacing: 1px;">${formType}</p>
        </div>
        <div style="padding: 30px;">
          <p style="font-size: 16px; color: #334155; margin-top: 0;">A new submission has been received. Here are the details:</p>
          <table style="width: 100%; border-collapse: collapse; margin-top: 20px; font-size: 15px;">
            <tbody>
              ${rows}
            </tbody>
          </table>
        </div>
        <div style="background-color: #f8fafc; padding: 15px; text-align: center; border-top: 1px solid #e2e8f0; font-size: 12px; color: #64748b;">
          This is an automated notification from the Harrington House Website.
        </div>
      </div>
    `;

    const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY');

    if (!RESEND_API_KEY) {
      throw new Error('Missing RESEND_API_KEY environment variable');
    }

    const resendResponse = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${RESEND_API_KEY}`,
      },
      body: JSON.stringify({
        from: `Harrington House <${FROM_EMAIL}>`,
        to: [TO_EMAIL],
        subject: subject,
        html: htmlContent,
      }),
    });

    const resendData = await resendResponse.json();

    if (!resendResponse.ok) {
      throw new Error(JSON.stringify(resendData));
    }

    return new Response(JSON.stringify({ success: true, id: resendData.id }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 400,
    });
  }
};
