import jwt from "jsonwebtoken";
import { appConfig } from "../../config/index.js";

export interface JwtPayload {
  sub: string;
  iat: number;
  exp: number;
  [key: string]: any;
}

function getJwtSecret(): string {
  if (process.env.JWT_SECRET) {
    return process.env.JWT_SECRET;
  }
  return appConfig.jwt.secret;
}

export class JwtAuth {
  static verifyToken(token: string): JwtPayload {
    try {
      const secret = getJwtSecret();
      const payload = jwt.verify(token, secret) as JwtPayload;
      return payload;
    } catch (error) {
      if (error instanceof jwt.TokenExpiredError) {
        throw new Error("Token has expired");
      } else if (error instanceof jwt.JsonWebTokenError) {
        throw new Error("Invalid token");
      } else {
        throw new Error("Token verification failed");
      }
    }
  }

  static extractUserIdFromAuthHeader(authHeader: string): string {
    if (!authHeader) {
      throw new Error("Missing Authorization header");
    }

    if (!authHeader.startsWith("Bearer ")) {
      throw new Error("Invalid Authorization header format. Expected: 'Bearer <token>'");
    }

    const token = authHeader.slice(7);
    if (!token || token.trim() === "") {
      throw new Error("Missing token in Authorization header");
    }

    const payload = this.verifyToken(token.trim());

    if (!payload.sub) {
      throw new Error("Token missing subject (sub) claim");
    }

    return payload.sub;
  }
}