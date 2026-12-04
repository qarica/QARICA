export type UserContext = {
  id: string;
  email: string | null;
  fullName: string | null;
  roleCodes: string[];
  permissions: string[];
  organizationId: string | null;
};
export type OrganizationInfo = { id: string; name: string; short_name: string | null };
