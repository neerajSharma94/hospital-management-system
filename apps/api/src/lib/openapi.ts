import { OpenAPIRegistry, OpenApiGeneratorV31, extendZodWithOpenApi } from "@asteasolutions/zod-to-openapi";
import { z } from "zod";

extendZodWithOpenApi(z);

export const registry = new OpenAPIRegistry();

export const bearerAuth = registry.registerComponent("securitySchemes", "bearerAuth", {
    type: "http",
    scheme: "bearer",
    bearerFormat: "JWT",
});

export const errorResponseSchema = z
    .object({
        error: z.object({
            message: z.string(),
            details: z.unknown().optional(),
        }),
    })
    .openapi("ErrorResponse");

export const errorResponses = {
    400: { description: "Validation error", content: { "application/json": { schema: errorResponseSchema } } },
    401: { description: "Missing or invalid token", content: { "application/json": { schema: errorResponseSchema } } },
    403: { description: "Insufficient role", content: { "application/json": { schema: errorResponseSchema } } },
    404: { description: "Not found", content: { "application/json": { schema: errorResponseSchema } } },
} as const;

export function buildOpenApiDocument() {
    const generator = new OpenApiGeneratorV31(registry.definitions);
    return generator.generateDocument({
        openapi: "3.1.0",
        info: {
            title: "Hospital Management System API",
            version: "2.0.0",
            description:
                "REST API for managing hospital staff, patients and patient vitals with role-based access control.",
        },
        servers: [{ url: "/api/v1" }],
    });
}
