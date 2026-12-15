import emojiRegex from 'emoji-regex';
import { NextFunction, Request, Response } from 'express';
import {
  CustomValidator,
  Meta,
  param,
  Schema,
  ValidationChain,
  ValidationError,
  validationResult,
} from 'express-validator';
import { Types } from 'mongoose';

type ErrorDetail = {
  message: string;
  errors: ValidationError[];
  statusCode: number;
};

const error = async (
  message: string,
  statusCode: number,
  errors: ValidationError[]
): Promise<ErrorDetail> => {
  return {
    message,
    statusCode,
    errors,
  };
};

const capitalize = (value: string) => value.charAt(0).toUpperCase() + value.slice(1);

const validateSchema = (validations: ValidationChain[]) => {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    await Promise.all(validations.map(validation => validation.run(req)));

    const errors = validationResult(req);
    if (errors.isEmpty()) {
      return next();
    }

    const validationError = await error(
      'The request failed due to a validation problem',
      422,
      errors.array()
    );

    res.status(422).json(validationError);
  };
};

/**
 * Custom validator to check if a value contains emoji characters
 * @param fieldName The name of the field being validated (used in error message)
 * @returns A validator function that throws an error if emoji characters are found
 */
export const noEmoji = (fieldName: string = 'Field'): CustomValidator => {
  return (value: string) => {
    const regex = emojiRegex();
    if (regex.test(value)) {
      throw new Error(`${fieldName} cannot contain emoji characters`);
    }
    return true;
  };
};

/**
 * Regular expression pattern for validating alphanumeric text with specific special characters
 * Ensures the text contains at least one letter and only allows letters, numbers, spaces, and specific symbols
 */
export const ALPHANUMERIC_WITH_SYMBOLS_PATTERN = /^(?=.*[a-zA-Z])[a-zA-Z0-9\s.@#]*$/;

/**
 * Validates if a string contains at least one letter and only allowed characters (letters, numbers, spaces, and specific symbols)
 * @param fieldName The name of the field being validated (used in error message)
 * @param allowedSymbols Optional string describing the allowed symbols in the error message
 * @returns A validator function that checks if the string matches the pattern
 */
export const validateAlphanumericWithSymbols = (
  fieldName: string,
  allowedSymbols: string = '. # @'
): CustomValidator => {
  return (value: string) => {
    if (!ALPHANUMERIC_WITH_SYMBOLS_PATTERN.test(value)) {
      throw new Error(
        `${fieldName} can only contain letters, numbers, spaces, and symbols like ${allowedSymbols}`
      );
    }
    return true;
  };
};

const checkValidId = (field: string) => {
  return param(field).isMongoId().withMessage('Invalid ID format');
};

const createPaginationSchema: Schema = {
  perPage: {
    in: ['params', 'query'],
    optional: {
      options: { nullable: true, checkFalsy: true },
    },
    isInt: {
      bail: true,
      options: { min: 1 },
      errorMessage: 'Per page should be positive number.',
    },
  },
  page: {
    in: ['params', 'query'],
    optional: {
      options: { nullable: true, checkFalsy: true },
    },
    isInt: {
      bail: true,
      options: { min: 1 },
      errorMessage: 'Page number should be positive number.',
    },
  },
  sortBy: {
    in: ['params', 'query'],
    optional: {
      options: { nullable: true, checkFalsy: true },
    },
    trim: true,
    errorMessage: 'Sort by field should be a string.',
  },
  sortOrder: {
    in: ['params', 'query'],
    optional: {
      options: { nullable: true, checkFalsy: true },
    },
    isIn: {
      options: [['asc', 'desc']],
      errorMessage: 'Sort order should be either asc or desc.',
    },
  },
  search: {
    in: ['params', 'query'],
    optional: {
      options: { nullable: true, checkFalsy: true },
    },
    trim: true,
    errorMessage: 'Search parameter should be a string.',
  },
  id: {
    in: ['params', 'query'],
    optional: {
      options: { nullable: true, checkFalsy: true },
    },
    isMongoId: {
      bail: true,
      errorMessage: 'Id should be object id.',
    },
  },
};

interface MongooseModel {
  findOne(filter: Record<string, unknown>): { exec(): Promise<Record<string, unknown> | null> };
}

function resolveMongooseModel(modelOrGetter: MongooseModel | (() => MongooseModel)): MongooseModel {
  if (typeof modelOrGetter !== 'function') {
    return modelOrGetter;
  }
  const candidate = modelOrGetter as MongooseModel & (() => unknown);
  if (typeof candidate.findOne === 'function') {
    return candidate;
  }
  return (modelOrGetter as () => MongooseModel)();
}

const uniqueFieldValidator =
  (modelOrGetter: MongooseModel | (() => MongooseModel), field: string): CustomValidator =>
  async (value: string, meta: Meta) => {
    const Model = resolveMongooseModel(modelOrGetter);
    const id = meta.req?.params?.id;

    const filter: Record<string, unknown> = {};
    filter[field] = value;

    if (id && Types.ObjectId.isValid(id)) {
      filter._id = { $ne: new Types.ObjectId(id) };
    }

    const exists = await Model.findOne(filter).exec();
    if (exists) {
      throw new Error(`${capitalize(field)} already exists`);
    }
    return true;
  };

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const slugFormatCheck = (value: string): boolean => {
  if (typeof value !== 'string' || !SLUG_PATTERN.test(value.trim())) {
    throw new Error('Slug must be lowercase letters, numbers, and hyphens only');
  }
  return true;
};

export { checkValidId, createPaginationSchema, uniqueFieldValidator, validateSchema };
