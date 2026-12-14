import type { EndpointParameter } from "./openapi";
import { INT32_MAX, INT32_MIN, checkStringFormat } from "./example-validation";
import { isMultipleOf } from "./number-constraints";
import { serializeParameter } from "./parameter-serialization";
import { getSelectedCharacterCount } from "./text-stats";

const DECIMAL_NUMBER_PATTERN =
  /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/;

type FallbackRequestParameter = {
  location?: EndpointParameter["location"];
  name: string;
  value: string;
};

export type RequestParameterValidationCode =
  | "boolean"
  | "enum"
  | "exclusive-maximum"
  | "exclusive-minimum"
  | "format"
  | "integer"
  | "maximum"
  | "max-length"
  | "minimum"
  | "min-length"
  | "multiple-of"
  | "number"
  | "pattern";

export type RequestParameterValidationIssue = {
  code: RequestParameterValidationCode;
  key: string;
  params: Record<string, string>;
};

export function getRequestParameterKey(parameter: {
  location: EndpointParameter["location"];
  name: string;
}) {
  return `${parameter.location}:${parameter.name}`;
}

function getComparableParameterKey(parameter: {
  location?: EndpointParameter["location"];
  name: string;
}) {
  const location = parameter.location ?? "header";
  const name =
    location === "header"
      ? parameter.name.trim().toLowerCase()
      : parameter.name;

  return `${location}:${name}`;
}

function createFallbackValueMap(
  fallbackParameters: FallbackRequestParameter[],
) {
  const fallbackValues = new Map<string, string>();

  for (const parameter of fallbackParameters) {
    const value = parameter.value.trim();
    if (value) {
      fallbackValues.set(getComparableParameterKey(parameter), value);
    }
  }

  return fallbackValues;
}

function getEffectiveParameterValue(
  parameter: EndpointParameter,
  values: Record<string, string>,
  fallbackValues: Map<string, string>,
) {
  const value = values[getRequestParameterKey(parameter)]?.trim();
  if (value) {
    return value;
  }

  return fallbackValues.get(getComparableParameterKey(parameter)) ?? "";
}

export function getMissingRequiredParameterKeys(
  parameters: EndpointParameter[],
  values: Record<string, string>,
  fallbackParameters: FallbackRequestParameter[] = [],
) {
  const fallbackValues = createFallbackValueMap(fallbackParameters);

  return parameters
    .filter((parameter) => {
      if (!parameter.required) {
        return false;
      }

      const value = getEffectiveParameterValue(
        parameter,
        values,
        fallbackValues,
      );
      // An empty array or object serializes to nothing, so it is not sent.
      return !value || serializeParameter(parameter, value).length === 0;
    })
    .map(getRequestParameterKey);
}

function createIssue(
  parameter: EndpointParameter,
  code: RequestParameterValidationCode,
  params: Record<string, string> = {},
): RequestParameterValidationIssue {
  return {
    code,
    key: getRequestParameterKey(parameter),
    params,
  };
}

function validateParameterValue(
  parameter: EndpointParameter,
  value: string,
): RequestParameterValidationIssue | null {
  if (
    parameter.enumValues &&
    parameter.enumValues.length > 0 &&
    !parameter.enumValues.includes(value)
  ) {
    return createIssue(parameter, "enum", {
      values: parameter.enumValues.join(", "),
    });
  }

  if (parameter.type === "boolean" && value !== "true" && value !== "false") {
    return createIssue(parameter, "boolean");
  }

  if (parameter.type === "number" || parameter.type === "integer") {
    const numericValue = Number(value);
    if (!DECIMAL_NUMBER_PATTERN.test(value) || !Number.isFinite(numericValue)) {
      return createIssue(parameter, "number");
    }

    if (parameter.type === "integer" && !Number.isInteger(numericValue)) {
      return createIssue(parameter, "integer");
    }

    if (
      parameter.type === "integer" &&
      parameter.format === "int32" &&
      (numericValue < INT32_MIN || numericValue > INT32_MAX)
    ) {
      return createIssue(parameter, "format", { format: "int32" });
    }

    if (parameter.minimum !== undefined && numericValue < parameter.minimum) {
      return createIssue(parameter, "minimum", {
        minimum: String(parameter.minimum),
      });
    }

    if (
      parameter.exclusiveMinimum !== undefined &&
      numericValue <= parameter.exclusiveMinimum
    ) {
      return createIssue(parameter, "exclusive-minimum", {
        minimum: String(parameter.exclusiveMinimum),
      });
    }

    if (parameter.maximum !== undefined && numericValue > parameter.maximum) {
      return createIssue(parameter, "maximum", {
        maximum: String(parameter.maximum),
      });
    }

    if (
      parameter.exclusiveMaximum !== undefined &&
      numericValue >= parameter.exclusiveMaximum
    ) {
      return createIssue(parameter, "exclusive-maximum", {
        maximum: String(parameter.exclusiveMaximum),
      });
    }

    if (
      parameter.multipleOf !== undefined &&
      !isMultipleOf(numericValue, parameter.multipleOf)
    ) {
      return createIssue(parameter, "multiple-of", {
        divisor: String(parameter.multipleOf),
      });
    }
  }

  if (
    parameter.format &&
    // A string format only constrains strings. Untyped parameters include
    // unions such as ["integer", "string"], where a number is valid too.
    parameter.type === "string" &&
    checkStringFormat(parameter.format, value) === false
  ) {
    return createIssue(parameter, "format", { format: parameter.format });
  }

  const characterCount =
    parameter.minLength !== undefined || parameter.maxLength !== undefined
      ? getSelectedCharacterCount(value, 0, value.length)
      : 0;
  if (
    parameter.minLength !== undefined &&
    characterCount < parameter.minLength
  ) {
    return createIssue(parameter, "min-length", {
      minimum: String(parameter.minLength),
    });
  }

  if (
    parameter.maxLength !== undefined &&
    characterCount > parameter.maxLength
  ) {
    return createIssue(parameter, "max-length", {
      maximum: String(parameter.maxLength),
    });
  }

  if (parameter.pattern) {
    try {
      let pattern: RegExp;
      try {
        pattern = new RegExp(parameter.pattern, "u");
      } catch {
        pattern = new RegExp(parameter.pattern);
      }

      if (!pattern.test(value)) {
        return createIssue(parameter, "pattern", {
          pattern: parameter.pattern,
        });
      }
    } catch {
      // Invalid patterns in imported schemas should not make requests unusable.
    }
  }

  return null;
}

export function getRequestParameterValidationIssues(
  parameters: EndpointParameter[],
  values: Record<string, string>,
  fallbackParameters: FallbackRequestParameter[] = [],
) {
  const fallbackValues = createFallbackValueMap(fallbackParameters);

  return parameters.flatMap((parameter) => {
    const value = getEffectiveParameterValue(parameter, values, fallbackValues);
    if (!value) {
      return [];
    }

    const issue = validateParameterValue(parameter, value);
    return issue ? [issue] : [];
  });
}
