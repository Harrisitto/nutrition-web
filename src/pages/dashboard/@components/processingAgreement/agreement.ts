/**
 * Version of the data processing agreement (GDPR art. 28) that the nutritionist has to accept. `null` = the
 * screen is INACTIVE (nothing is shown and nobody is asked).
 *
 * The text is a draft pending review by a lawyer and it is NOT in this public repo. To activate it:
 *  1. put the final text in public/processingAgreement/langEs.txt and langEn.txt,
 *  2. set the version here (an integer),
 *  3. activate the same version in the database.
 */
export const PROCESSING_AGREEMENT_VERSION: number | null = null;
