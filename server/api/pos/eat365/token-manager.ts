import { db } from '../../../db';
import { eat365Configs } from '../../../../shared/schema';

interface TokenData {
  access_token: string;
  token_type: string;
  expires_in: number;
  obtained_at: number;
}

// In-memory token storage (in production, use Redis or database)
const tokenCache = new Map<string, TokenData>();

export class Eat365TokenManager {
  private static instance: Eat365TokenManager;
  
  static getInstance(): Eat365TokenManager {
    if (!Eat365TokenManager.instance) {
      Eat365TokenManager.instance = new Eat365TokenManager();
    }
    return Eat365TokenManager.instance;
  }

  /**
   * Get a valid access token, refreshing if necessary
   */
  async getValidToken(): Promise<string> {
    const config = await this.getConfig();
    if (!config) {
      throw new Error('Eat365 configuration not found');
    }

    const cacheKey = `${config.storeId}:${config.apiKey}`;
    const cached = tokenCache.get(cacheKey);

    // Check if we have a valid cached token (with 5 minute buffer)
    if (cached && this.isTokenValid(cached, 300)) {
      console.log('Using cached OAuth token');
      return cached.access_token;
    }

    // Get new token
    console.log('Obtaining new OAuth token');
    const newToken = await this.fetchNewToken(config);
    
    // Cache the token
    tokenCache.set(cacheKey, {
      ...newToken,
      obtained_at: Date.now()
    });

    return newToken.access_token;
  }

  /**
   * Force refresh the token
   */
  async refreshToken(): Promise<string> {
    const config = await this.getConfig();
    if (!config) {
      throw new Error('Eat365 configuration not found');
    }

    console.log('Force refreshing OAuth token');
    const newToken = await this.fetchNewToken(config);
    
    const cacheKey = `${config.storeId}:${config.apiKey}`;
    tokenCache.set(cacheKey, {
      ...newToken,
      obtained_at: Date.now()
    });

    return newToken.access_token;
  }

  /**
   * Clear all cached tokens
   */
  clearCache(): void {
    tokenCache.clear();
    console.log('OAuth token cache cleared');
  }

  private async getConfig() {
    const [config] = await db
      .select()
      .from(eat365Configs)
      .limit(1);

    return config;
  }

  private isTokenValid(token: TokenData, bufferSeconds: number = 0): boolean {
    const expiresAt = token.obtained_at + (token.expires_in * 1000);
    const now = Date.now();
    const bufferMs = bufferSeconds * 1000;
    
    return now < (expiresAt - bufferMs);
  }

  private async fetchNewToken(config: any): Promise<TokenData> {
    const tokenUrl = `${config.apiUrl}/o/oauth2/token`;
    
    console.log('Fetching OAuth token from:', tokenUrl);
    console.log('Using client_id:', config.storeId);

    const response = await fetch(tokenUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        client_id: config.storeId,
        grant_type: 'client_credentials',
        client_secret: config.apiKey,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('OAuth token request failed:', response.status, errorText);
      throw new Error(`OAuth failed: ${response.status} - ${errorText.substring(0, 200)}`);
    }

    const responseText = await response.text();
    console.log('OAuth response received:', responseText.substring(0, 200));

    let tokenData;
    try {
      tokenData = JSON.parse(responseText);
    } catch (e) {
      console.error('Failed to parse OAuth response as JSON:', responseText.substring(0, 200));
      throw new Error('OAuth endpoint returned invalid JSON response');
    }

    if (!tokenData.access_token) {
      throw new Error('No access token received from OAuth endpoint');
    }

    console.log('OAuth token obtained successfully, expires in:', tokenData.expires_in, 'seconds');

    return {
      access_token: tokenData.access_token,
      token_type: tokenData.token_type || 'Bearer',
      expires_in: tokenData.expires_in || 3600,
      obtained_at: Date.now()
    };
  }

  /**
   * Get token info for debugging
   */
  getTokenInfo(): { [key: string]: any } {
    const info: { [key: string]: any } = {};
    
    for (const [key, token] of Array.from(tokenCache.entries())) {
      info[key] = {
        token_type: token.token_type,
        expires_in: token.expires_in,
        obtained_at: new Date(token.obtained_at).toISOString(),
        expires_at: new Date(token.obtained_at + token.expires_in * 1000).toISOString(),
        is_valid: this.isTokenValid(token),
        seconds_until_expiry: Math.floor((token.obtained_at + token.expires_in * 1000 - Date.now()) / 1000)
      };
    }

    return info;
  }
}

export default Eat365TokenManager.getInstance();