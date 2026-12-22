import { requestJson } from "@/services/api-client";
import { normalizeUser, type ApiUser } from "@/services/user-normalizer";
import type { AuthTokens } from "@/types/api";
import type { User } from "@/types/domain";

export type LoginInput = {
  email: string;
  password: string;
  /** Authenticator or recovery code, once the API asked for it. */
  twoFactorCode?: string;
};

export type TwoFactorStatus = {
  enabled: boolean;
  enabledAt: string | null;
  recoveryCodesLeft: number;
};

export type TwoFactorSetup = {
  secret: string;
  /** Contains the secret: show it as a QR code in the browser only. */
  otpauthUrl: string;
};

export type LoginResult = {
  user: User;
  tokens: AuthTokens;
};

type ApiLoginResult = {
  user: ApiUser;
  tokens: AuthTokens;
};

const normalizeLoginResult = (result: ApiLoginResult): LoginResult => ({
  user: normalizeUser(result.user),
  tokens: result.tokens,
});

export const authService = {
  async login(input: LoginInput): Promise<LoginResult> {
    const result = await requestJson<ApiLoginResult, LoginInput>({
      method: "POST",
      path: "/auth/login",
      body: input,
      auth: false,
      retryOnUnauthorized: false,
    });

    return normalizeLoginResult(result);
  },

  async refresh(refreshToken: string): Promise<LoginResult> {
    const result = await requestJson<ApiLoginResult, { refreshToken: string }>({
      method: "POST",
      path: "/auth/refresh",
      body: { refreshToken },
      auth: false,
      retryOnUnauthorized: false,
    });

    return normalizeLoginResult(result);
  },

  async logout(refreshToken: string): Promise<void> {
    await requestJson<void, { refreshToken: string }>({
      method: "POST",
      path: "/auth/logout",
      body: { refreshToken },
      auth: false,
      retryOnUnauthorized: false,
    });
  },

  async me(): Promise<User> {
    const user = await requestJson<ApiUser>({
      path: "/auth/me",
    });

    return normalizeUser(user);
  },

  /** Always succeeds, so nobody can find out which emails have an account. */
  async forgotPassword(email: string): Promise<void> {
    await requestJson<unknown, { email: string }>({
      method: "POST",
      path: "/auth/forgot-password",
      body: { email },
      auth: false,
      retryOnUnauthorized: false,
    });
  },

  /** Also ends all sessions of the account. */
  async resetPassword(token: string, password: string): Promise<void> {
    await requestJson<unknown, { token: string; password: string }>({
      method: "POST",
      path: "/auth/reset-password",
      body: { token, password },
      auth: false,
      retryOnUnauthorized: false,
    });
  },

  async twoFactorStatus(): Promise<TwoFactorStatus> {
    return requestJson<TwoFactorStatus>({ path: "/auth/2fa" });
  },

  async twoFactorSetup(): Promise<TwoFactorSetup> {
    return requestJson<TwoFactorSetup>({ method: "POST", path: "/auth/2fa/setup" });
  },

  /** The recovery codes are returned only here. */
  async twoFactorEnable(code: string): Promise<{ enabled: boolean; recoveryCodes: string[] }> {
    return requestJson<{ enabled: boolean; recoveryCodes: string[] }, { code: string }>({
      method: "POST",
      path: "/auth/2fa/enable",
      body: { code },
    });
  },

  async twoFactorDisable(input: { password: string; code: string }): Promise<void> {
    await requestJson<unknown, { password: string; code: string }>({
      method: "POST",
      path: "/auth/2fa/disable",
      body: input,
    });
  },
};
