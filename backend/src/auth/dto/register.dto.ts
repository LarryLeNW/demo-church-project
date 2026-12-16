import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, Matches, MaxLength, MinLength } from 'class-validator';

export class RegisterDto {
  @ApiProperty({ minLength: 3, maxLength: 50, example: 'nguyenvana' })
  @IsString()
  @IsNotEmpty({ message: 'Tên đăng nhập không được để trống' })
  @MinLength(3, { message: 'Tên đăng nhập phải có ít nhất 3 ký tự' })
  @MaxLength(50, { message: 'Tên đăng nhập không được dài quá 50 ký tự' })
  @Matches(/^[a-zA-Z0-9._-]+$/, { message: 'Tên đăng nhập chỉ được có chữ, số, dấu chấm, gạch ngang và gạch dưới' })
  username: string;

  @ApiProperty({ minLength: 6, example: 'MatKhau@123' })
  @IsString()
  @MinLength(6, { message: 'Mật khẩu phải có ít nhất 6 ký tự' })
  password: string;
}
