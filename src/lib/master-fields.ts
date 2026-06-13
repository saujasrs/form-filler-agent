export const masterFields = [
  { key: "firstName", label: "First name", aliases: ["first", "fname", "given", "applicant first", "borrower first"] },
  { key: "lastName", label: "Last name", aliases: ["last", "lname", "surname", "family", "applicant last", "borrower last"] },
  { key: "email", label: "Email", aliases: ["email", "mail", "contact email"] },
  { key: "phone", label: "Phone", aliases: ["phone", "mobile", "cell", "contact phone"] },
  { key: "address", label: "Address", aliases: ["address", "addr", "street", "residential", "mailing"] },
  { key: "dateOfBirth", label: "Date of birth", aliases: ["dob", "birth", "date of birth"] },
  { key: "employmentStatus", label: "Employment status", aliases: ["employment", "job", "work", "occupation", "status"] },
  { key: "annualIncome", label: "Annual income", aliases: ["income", "salary", "gross", "annual", "yearly"] },
] as const;

export type MasterFieldKey = (typeof masterFields)[number]["key"];

export type CustomerValues = Record<MasterFieldKey, string | number>;

export function customerValue(
  customer: {
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    address: string;
    dateOfBirth: Date;
    employmentStatus: string;
    annualIncome: number;
  },
  key: string,
) {
  const values: Record<string, string> = {
    firstName: customer.firstName,
    lastName: customer.lastName,
    email: customer.email,
    phone: customer.phone,
    address: customer.address,
    dateOfBirth: customer.dateOfBirth.toISOString().slice(0, 10),
    employmentStatus: customer.employmentStatus,
    annualIncome: String(customer.annualIncome),
  };

  return values[key] ?? "";
}

export function normalizeFieldText(value: string) {
  return value
    .toLowerCase()
    .replace(/[_-]+/g, " ")
    .replace(/[^a-z0-9 ]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}
