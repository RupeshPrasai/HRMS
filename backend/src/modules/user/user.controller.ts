import { Body, Controller, Get, Param, Patch, Post, Put } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Access, CurrentUser } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/auth-user';
import { CreateUserDto, RolePermissionsDto, UpdateUserDto } from './dto/user.dto';
import { UserService } from './user.service';

@ApiTags('Users')
@ApiBearerAuth()
@Access('USER')
@Controller()
export class UserController {
  constructor(private readonly users: UserService) {}

  @Get('users')
  findAll(@CurrentUser() actor: AuthUser) {
    return this.users.findAll(actor);
  }

  @Post('users')
  create(@CurrentUser() actor: AuthUser, @Body() dto: CreateUserDto) {
    return this.users.create(actor, dto);
  }

  @Get('users/:id')
  findOne(@CurrentUser() actor: AuthUser, @Param('id') id: string) {
    return this.users.findOne(actor, id);
  }

  // PUT, so that these need USER:UPDATE.
  @Put('users/:id/temporary-password')
  resetPassword(@CurrentUser() actor: AuthUser, @Param('id') id: string) {
    return this.users.resetPassword(actor, id);
  }

  @Put('users/:id/sign-out')
  signOut(@CurrentUser() actor: AuthUser, @Param('id') id: string) {
    return this.users.signOut(actor, id);
  }

  @Patch('users/:id')
  update(@CurrentUser() actor: AuthUser, @Param('id') id: string, @Body() dto: UpdateUserDto) {
    return this.users.update(actor, id, dto);
  }

  @Get('roles')
  roles() {
    return this.users.roles();
  }

  @Put('roles/:id/permissions')
  setPermissions(@CurrentUser() actor: AuthUser, @Param('id') id: string, @Body() dto: RolePermissionsDto) {
    return this.users.setPermissions(actor, id, dto.permissions);
  }
}
