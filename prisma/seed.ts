import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const mappings = {
  lenderA: [
    ["firstName", "fname", "First name"],
    ["lastName", "lname", "Last name"],
    ["email", "email", "Email"],
    ["phone", "phone", "Phone"],
    ["address", "address", "Home address"],
    ["dateOfBirth", "dob", "Date of birth"],
    ["employmentStatus", "employment_status", "Employment status"],
    ["annualIncome", "annual_income", "Annual income"],
  ],
  lenderB: [
    ["firstName", "applicant_first_name", "Applicant first name"],
    ["lastName", "applicant_last_name", "Applicant last name"],
    ["email", "contact_email", "Contact email"],
    ["phone", "contact_phone", "Contact phone"],
    ["address", "residential_address", "Residential address"],
    ["dateOfBirth", "birth_date", "Birth date"],
    ["employmentStatus", "job_status", "Job status"],
    ["annualIncome", "gross_income", "Gross annual income"],
  ],
  lenderC: [
    ["firstName", "borrower_fname", "Borrower first name"],
    ["lastName", "borrower_lname", "Borrower last name"],
    ["email", "borrower_email", "Borrower email"],
    ["phone", "borrower_phone", "Borrower phone"],
    ["address", "mailing_addr", "Mailing address"],
    ["dateOfBirth", "borrower_dob", "Borrower DOB"],
    ["employmentStatus", "work_situation", "Work situation"],
    ["annualIncome", "income_yearly", "Yearly income"],
  ],
} as const;

async function upsertForm(
  name: string,
  url: string,
  description: string,
  rows: readonly (readonly [string, string, string])[],
) {
  const form = await prisma.targetForm.upsert({
    where: { id: name.toLowerCase().replace(/\s+/g, "-") },
    update: { name, url, description },
    create: {
      id: name.toLowerCase().replace(/\s+/g, "-"),
      name,
      url,
      description,
      submitMode: "STOP_BEFORE_SUBMIT",
    },
  });

  for (const [masterField, targetField, targetLabel] of rows) {
    await prisma.fieldMapping.upsert({
      where: {
        targetFormId_masterField_targetField: {
          targetFormId: form.id,
          masterField,
          targetField,
        },
      },
      update: {
        targetLabel,
        confidence: 0.98,
        approved: true,
        source: "seed",
      },
      create: {
        targetFormId: form.id,
        masterField,
        targetField,
        targetLabel,
        confidence: 0.98,
        approved: true,
        source: "seed",
      },
    });
  }
}

async function main() {
  await prisma.customerProfile.upsert({
    where: { id: "demo-customer" },
    update: {},
    create: {
      id: "demo-customer",
      firstName: "Maya",
      lastName: "Patel",
      email: "maya.patel@example.com",
      phone: "555-0198",
      address: "421 Market Street, San Francisco, CA 94105",
      dateOfBirth: new Date("1989-04-17T00:00:00.000Z"),
      employmentStatus: "Full-time employed",
      annualIncome: 142000,
    },
  });

  await upsertForm(
    "Lender A",
    "/demo/forms/lender-a",
    "Classic portal with short field names.",
    mappings.lenderA,
  );
  await upsertForm(
    "Lender B",
    "/demo/forms/lender-b",
    "Applicant-focused field naming.",
    mappings.lenderB,
  );
  await upsertForm(
    "Lender C",
    "/demo/forms/lender-c",
    "Borrower-style mortgage application.",
    mappings.lenderC,
  );
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
