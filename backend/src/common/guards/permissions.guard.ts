import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Request } from 'express';
import type { AuthenticatedUser } from '../../auth/interfaces/authenticated-user.interface';
import { PERMISSIONS_KEY } from '../decorators/permissions.decorator';

interface AuthenticatedRequest extends Request {
  user?: AuthenticatedUser;
}

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<string[]>(
      PERMISSIONS_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (!required?.length) return true;

    const user = context.switchToHttp().getRequest<AuthenticatedRequest>().user;
    const roles: string[] = user?.roles ?? [];
    if (!roles.includes('super_admin') && !roles.includes('admin')) {
      throw new ForbiddenException('Admin access required');
    }
    if (roles.includes('super_admin')) return true;

    const scope: string[] = user?.scope ?? [];
    if (
      scope.includes('*') ||
      required.every((permission) => scope.includes(permission))
    ) {
      return true;
    }
    throw new ForbiddenException('Insufficient permissions');
  }
}
