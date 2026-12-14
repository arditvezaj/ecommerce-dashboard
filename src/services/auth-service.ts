import { requestJson } from "@/services/api-client";
import { normalizeUser, type ApiUser } from "@/services/user-normalizer";
import type { AuthTokens } from "@/types/api";
import type { User } from "@/types/domain";

export type LoginInput = {
  email: string;
  password: string;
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
};
