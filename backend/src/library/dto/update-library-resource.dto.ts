import { PartialType } from '@nestjs/swagger';
import { CreateLibraryResourceDto } from './create-library-resource.dto.js';

export class UpdateLibraryResourceDto extends PartialType(CreateLibraryResourceDto) {}
