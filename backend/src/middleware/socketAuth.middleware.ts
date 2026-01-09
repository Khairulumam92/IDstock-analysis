import { Socket } from 'socket.io';
import jwt from 'jsonwebtoken';

interface JwtPayload {
  userId: string;
  email: string;
  role: string;
}

export const authenticateSocket = async (socket: Socket, next: any) => {
  try {
    const token = socket.handshake.auth.token || socket.handshake.headers.authorization?.replace('Bearer ', '');

    if (!token) {
      // Allow anonymous connections but mark them
      (socket as any).userId = null;
      return next();
    }

    if (!process.env.JWT_SECRET) {
      return next(new Error('JWT secret not configured'));
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET) as JwtPayload;
    (socket as any).userId = decoded.userId;
    (socket as any).userEmail = decoded.email;
    (socket as any).userRole = decoded.role;

    next();
  } catch (error) {
    // Allow connection even if token is invalid (for public features)
    // But mark as anonymous
    (socket as any).userId = null;
    next();
  }
};