import { Controller, Post, Body, Get, UseGuards, Request } from '@nestjs/common';
import { ApiTags, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';

@ApiTags('Authentication')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  @ApiResponse({
    status: 201,
    description: 'User registered successfully',
  })
  register(@Body() registerDto: RegisterDto) {
    return this.authService.register(registerDto);
  }

  @Post('login')
  @ApiResponse({
    status: 200,
    description: 'Login successful',
  })
  login(@Body() loginDto: LoginDto) {
    return this.authService.login(loginDto);
  }

  @Get('me')
  @ApiBearerAuth()
  @ApiResponse({
    status: 200,
    description: 'Get current user information',
  })
  getCurrentUser(@Request() req: any) {
    // Extract user ID from JWT token
    const userId = req.user?.sub || req.headers.authorization?.split(' ')[1];
    if (!userId) {
      return { message: 'User not authenticated' };
    }
    return this.authService.getCurrentUser(userId);
  }

  @Post('validate-token')
  @ApiResponse({
    status: 200,
    description: 'Token is valid',
  })
  validateToken(@Body() body: { token: string }) {
    return this.authService.validateToken(body.token);
  }
}
