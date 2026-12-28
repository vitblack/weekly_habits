import { Body, Controller, Delete, HttpCode, Param, Patch, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import {
  createChildSchema,
  familyInviteTokenSchema,
  updateChildSchema,
  type FamilyInviteTokenInput,
} from '@weekly-habits/shared';
import { z } from 'zod';
import { CurrentUser, Public, type AuthUser } from '../common/auth-user.js';
import { FamilyService } from './family.service.js';
import { ParentsService } from './parents.service.js';

const familyNameSchema = z.object({ name: z.string().trim().min(1).max(60) });
const createFamilySchema = familyNameSchema.partial().default({});
const idSchema = z.uuid();

/** Every change returns the caller's refreshed MeDto, so clients update in one step. */
@Controller('family')
export class FamilyController {
  constructor(
    private readonly family: FamilyService,
    private readonly parents: ParentsService,
  ) {}

  @Post()
  create(
    @CurrentUser() user: AuthUser,
    @Body({ schema: createFamilySchema }) body: { name?: string },
  ) {
    return this.family.create(user.id, body.name);
  }

  @Patch()
  rename(
    @CurrentUser() user: AuthUser,
    @Body({ schema: familyNameSchema }) body: { name: string },
  ) {
    return this.family.rename(user.id, body.name);
  }

  @Post('code')
  regenerateCode(@CurrentUser() user: AuthUser) {
    return this.family.regenerateCode(user.id);
  }

  @Post('invite')
  invite(@CurrentUser() user: AuthUser) {
    return this.parents.invite(user.id);
  }

  @Post('invite/preview')
  @HttpCode(200)
  @Public()
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  previewInvite(@Body({ schema: familyInviteTokenSchema }) body: FamilyInviteTokenInput) {
    return this.parents.preview(body.token);
  }

  @Post('join')
  @HttpCode(200)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  join(
    @CurrentUser() user: AuthUser,
    @Body({ schema: familyInviteTokenSchema }) body: FamilyInviteTokenInput,
  ) {
    return this.parents.join(user, body.token);
  }

  @Delete('parents/:id')
  removeParent(@CurrentUser() user: AuthUser, @Param('id', { schema: idSchema }) id: string) {
    return this.parents.remove(user.id, id);
  }

  @Post('children')
  addChild(
    @CurrentUser() user: AuthUser,
    @Body({ schema: createChildSchema }) body: z.output<typeof createChildSchema>,
  ) {
    return this.family.addChild(user.id, body);
  }

  @Patch('children/:id')
  updateChild(
    @CurrentUser() user: AuthUser,
    @Param('id', { schema: idSchema }) id: string,
    @Body({ schema: updateChildSchema }) body: z.output<typeof updateChildSchema>,
  ) {
    return this.family.updateChild(user.id, id, body);
  }

  @Delete('children/:id')
  removeChild(@CurrentUser() user: AuthUser, @Param('id', { schema: idSchema }) id: string) {
    return this.family.removeChild(user.id, id);
  }
}
