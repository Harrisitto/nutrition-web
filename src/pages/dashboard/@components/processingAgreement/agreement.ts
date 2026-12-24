/**
 * Version of the data processing agreement (GDPR art. 28) that the nutritionist has to accept. `null` hides the
 * screen (nothing is shown and nobody is asked).
 *
 * Version 1 is a trial text for the test period, NOT reviewed by a lawyer yet. The text lives in
 * public/processingAgreement/langEs.txt and langEn.txt.
 *
 * When the final text arrives:
 *  1. replace both texts,
 *  2. set version 2 here,
 *  3. add version 2 with its required_from in the database (a new migration in ../supabase).
 */
export const PROCESSING_AGREEMENT_VERSION: number | null = 1;
