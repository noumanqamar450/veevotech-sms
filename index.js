export class VeevoTechSms {
  /**
   * @param {Object} config
   * @param {string} config.apiKey - Your unique up to 45 chars long hash key.
   */
  constructor({ apiKey }) {
    if (!apiKey) {
      throw new Error("VeevoTech SMS Initialization Error: apiKey is required.");
    }
    this.apiKey = apiKey;
    this.baseUrl = 'https://api.veevotech.com/v3';
  }

  /**
   * Internal HTTP handler using native fetch
   */
  async _request(endpoint, payload) {
    try {
      const response = await fetch(`${this.baseUrl}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          apikey: this.apiKey,
          ...payload
        })
      });

      if (!response.ok) {
        return this._formatError('HTTP_ERROR', `HTTP Request failed with status ${response.status}`);
      }

      const data = await response.json();

      // Catch explicit platform execution or billing errors
      if (data.STATUS === 'ERROR' || data.ERROR_FILTER) {
        return this._formatError(
          data.ERROR_FILTER || 'PROCESSING_ERROR',
          data.ERROR_DESCRIPTION || 'The SMS engine failed to process this request.',
          data.ERROR_CODE || 'N/A',
          data
        );
      }

      return { status: 'SUCCESS', data };
    } catch (error) {
      return this._formatError('NETWORK_ERROR', error.message || 'Failed to connect to SMS Gateway.');
    }
  }

  /**
   * Send single or bulk SMS messages
   * @param {Object} params
   * @param {string} params.to - Receiver's mobile number in international format (+923001234567)
   * @param {string} params.message - The text message content
   * @param {string} [params.senderId="Default"] - Optional whitelisted Sender ID (Masking)
   */
  async sendSMS({ to, message, senderId = 'Default' }) {
    if (!to) return this._formatError('PARAMETERS_MISSING', 'Receiver number (to) is missing.');
    if (!message) return this._formatError('SMS_TEXT_MISSING', 'Message body (message) is missing.');

    return this._request('/sendsms', {
      receivernum: to,
      sendernum: senderId,
      textmessage: message
    });
  }

  /**
   * Dispatches text-to-speech verification alerts automatically routed via the VT-vOTP framework
   * @param {Object} params
   * @param {string} params.to - Receiver's mobile number in international format (+923001234567)
   * @param {string} params.message - The OTP message content (e.g., "Your code is 1234")
   */
  async sendVoiceOTP({ to, message }) {
    return this.sendSMS({ to, message, senderId: 'VT-vOTP' });
  }

  _formatError(filter, description, code = 'N/A', original = null) {
    return {
      status: 'ERROR',
      error: { filter, description, code, original }
    };
  }
}