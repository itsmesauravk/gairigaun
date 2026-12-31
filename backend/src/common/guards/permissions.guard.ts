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
    // Super admins always have full workspace access. Every other workspace
    // role is authorised purely by its granted permissions, so custom roles
    // (for example a journal-only role) work without being named admin.
    if (roles.includes('super_admin')) return true;

    const scope: string[] = user?.scope ?? [];
    if (required.every((permission) => this.hasPermission(scope, permission))) {
      return true;
    }
    throw new ForbiddenException('Insufficient permissions');
  }
  private hasPermission(scope: string[], required: string): boolean {
    if (scope.includes('*')) return true;
    if (scope.includes(required)) return true;

    // Umbrella content permissions continue to cover every granular content
    // permission so existing admin roles keep working.
    if (required.startsWith('content.')) {
      if (
        required.endsWith('.view') &&
        (scope.includes('content.view') || scope.includes('content.publish'))
      ) {
        return true;
      }
      if (!required.endsWith('.view') && scope.includes('content.publish')) {
        return true;
      }
    }

    // Any action on a resource implies read access to that resource, e.g.
    // content.journal.create lets the holder open the Journal tab and list posts.
    if (required.endsWith('.view')) {
      const prefix = `${required.slice(0, -'.view'.length)}.`;
      if (scope.some((entry) => entry.startsWith(prefix))) return true;
    }

    return false;
  }
}
