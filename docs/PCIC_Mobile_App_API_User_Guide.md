# PCIC Mobile App API User Guide

Endpoint details and request examples for the PCIC Mobile App API.

> **Note:** Include the `Region` field in every `/api` request body. The API uses it to select the correct regional database. The authentication endpoints (`/generate_token`, `/refresh_token`) do not use `Region`.

## 1. Authentication

All protected `/api` requests require an API key and a JWT access token.

```http
Authorization: Bearer <token>
x-api-key: <your_api_key>
Content-Type: application/json
```

Request fields follow the API code. Only required fields have a `// Required` comment. Remove these comments before sending JSON. Example values are placeholders; replace them with your request data.

---

### `GET /generate_token`

Generates an access token (and refresh token). No request body. Not protected by the API key or the bearer token.

**Auth:** none

**Request Body**

None.

```jsonc
{}
```

**Response**

```http
HTTP 200 OK
Content-Type: application/json
```

Body: `access_token`, `refresh_token` and `expires_in`.

---

### `POST /refresh_token`

Refreshes the JWT access token. Requires the `x-api-key` header, but no bearer token. If this path returns 404, the API also accepts `POST /api/refresh_token`.

**Auth:** api-key

**Request Body**

```jsonc
{
  "refresh_token": "REFRESH-TOKEN" // Required
}
```

**Response**

```http
HTTP 200 OK
Content-Type: application/json
```

Body: `access_token` and `expires_in`.

---

## Farmers

### `POST /api/get_pabs_farmersID`

get PABSFarmers ID

**Request Body**

```jsonc
{
  "Region": 3, // Required
  "FirstName": null,
  "SurName": null,
  "BirthDate": "1990-01-15",
  "RSBSANo": null,
  "NCFRSNo": null
}
```

**Response**

```http
HTTP 200 OK
Content-Type: application/json
```

Body: Stored procedure result returned as JSON.

---

### `POST /api/get_pabs_farmers_detail`

get PABSFarmers Detail

**Request Body**

```jsonc
{
  "Region": 3, // Required
  "FarmersID": 12345
}
```

**Response**

```http
HTTP 200 OK
Content-Type: application/json
```

Body: Stored procedure result returned as JSON.

---

### `POST /api/get_pabs_farmers_rejection_details`

get PABSFarmers Rejection Details

**Request Body**

```jsonc
{
  "Region": 3, // Required
  "UID": "UID-001"
}
```

**Response**

```http
HTTP 200 OK
Content-Type: application/json
```

Body: Stored procedure result returned as JSON.

---

### `POST /api/send_farmer_details_to_onprem`

send Farmer Details To On Prem

**Request Body**

```jsonc
{
  "Region": 3, // Required
  "Username": "juan.delacruz", // Required
  "SurName": "EXAMPLE", // Required
  "FirstName": "EXAMPLE", // Required
  "MiddleName": null,
  "Street": null,
  "Barangay": "EXAMPLE",
  "Municipality": "EXAMPLE",
  "Province": "EXAMPLE",
  "DtBirth": "1990-01-15", // Required
  "Gender": "EXAMPLE",
  "CivilStatus": "EXAMPLE",
  "Spouse": null,
  "PrimaryBeneficiary": "EXAMPLE",
  "Mobile": "09123456789",
  "Email": null,
  "TribeID": 1,
  "PWDID": 1,
  "PWDIDNo": null,
  "UID": "UID-001", // Required
  "SecondaryBeneficiary": null,
  "IDImageLink": "https://example.com/image.png", // Required
  "SelfieImageLink": "https://example.com/image.png" // Required
}
```

**Response**

```http
HTTP 200 OK
Content-Type: application/json
```

Body: Stored procedure result returned as JSON.

---

### `POST /api/update_farmers_detail`

update Farmers Detail

**Request Body**

```jsonc
{
  "Region": 3, // Required
  "FarmersID": 12345, // Required
  "PaymentMethodID": 1, // Required
  "Mobile": "09123456789"
}
```

**Response**

```http
HTTP 200 OK
Content-Type: application/json
```

Body: Stored procedure result returned as JSON.

---

## Farms

### `POST /api/get_pabs_farm`

get PABSFarms

**Request Body**

```jsonc
{
  "Region": 3, // Required
  "FarmersID": 12345,
  "RSBSANo": null
}
```

**Response**

```http
HTTP 200 OK
Content-Type: application/json
```

Body: Stored procedure result returned as JSON.

---

### `POST /api/get_pabs_farm_detail`

get PABSFarms Detail

**Request Body**

```jsonc
{
  "Region": 3, // Required
  "FarmID": 111
}
```

**Response**

```http
HTTP 200 OK
Content-Type: application/json
```

Body: Stored procedure result returned as JSON.

---

### `POST /api/send_farm_details_to_onprem`

send Farm Details To On Prem

**Request Body**

```jsonc
{
  "Region": 3, // Required
  "FarmersID": 12345, // Required
  "Sitio": null,
  "Barangay": "EXAMPLE", // Required
  "Municipality": "EXAMPLE", // Required
  "Province": "EXAMPLE", // Required
  "North": "EXAMPLE", // Required
  "East": "EXAMPLE", // Required
  "West": "EXAMPLE", // Required
  "South": "EXAMPLE", // Required
  "FarmArea": 100, // Required
  "LandCategory": "EXAMPLE", // Required
  "SoilType": null,
  "Topography": null,
  "IrrigationType": null,
  "TenurialStatus": "EXAMPLE", // Required
  "GeorefID": "R03-54-18-012-000077",
  "UID": "UID-001" // Required
}
```

**Response**

```http
HTTP 200 OK
Content-Type: application/json
```

Body: Stored procedure result returned as JSON.

---

## Application Rice and Corn

### `POST /api/send_application_to_onprem_rccr`

send Application To On Prem RCCR

**Request Body**

```jsonc
{
  "Region": 3, // Required
  "LineCode": "RC", // Required
  "FarmersID": 12345, // Required
  "FarmID": 111, // Required
  "AreaInsured": 100, // Required
  "VarietyID": 1, // Required
  "TypeOfPlanting": 0, // Required
  "DateOfSowing": "2026-01-01", // Required
  "AmountOfCover": 100, // Required
  "IsFree": 1, // Required
  "UID": "UID-001", // Required
  "AppType": "New",
  "FarmerCategory": "Self-Financed",
  "DesiredAC": null,
  "IsDPConsent": 1,
  "PaymentMethod": 1,
  "GCashNumber": 0,
  "CropType": null,
  "Premium": 100,
  "SignatureImageLink": "https://example.com/image.png",
  "DocIFPB": null,
  "North": "EXAMPLE", // Required
  "South": "EXAMPLE", // Required
  "East": "EXAMPLE", // Required
  "West": "EXAMPLE", // Required
  "PrimBenFirstName": "EXAMPLE", // Required
  "PrimBenMiddleName": null,
  "PrimBenLastName": "EXAMPLE", // Required
  "PrimBenSuffix": null,
  "PrimBenRelationship": "EXAMPLE", // Required
  "PrimBenBirthday": "1990-01-15", // Required
  "GuardFirstName": null,
  "GuardMiddleName": null,
  "GuardLastName": null,
  "GuardSuffix": null,
  "GuardRelationship": null,
  "GuardBirthday": "1990-01-15"
}
```

**Response**

```http
HTTP 200 OK
Content-Type: application/json
```

Body: Stored procedure result returned as JSON.

---

### `POST /api/get_applications_rccr`

get Applications RCCR

**Request Body**

```jsonc
{
  "Region": 3, // Required
  "LineCode": "RC", // Required
  "FarmersID": 12345 // Required
}
```

**Response**

```http
HTTP 200 OK
Content-Type: application/json
```

Body: Stored procedure result returned as JSON.

---

### `POST /api/get_application_rccr_by_uid`

get Applications RCCRBy UID

**Request Body**

```jsonc
{
  "Region": 3, // Required
  "LineCode": "RC", // Required
  "UID": "UID-001" // Required
}
```

**Response**

```http
HTTP 200 OK
Content-Type: application/json
```

Body: Stored procedure result returned as JSON.

---

## Claims Rice and Corn

### `POST /api/send_claim_to_onprem_rccr`

send Claim To On Prem RCCR

**Request Body**

```jsonc
{
  "Region": 3, // Required
  "IRID": 1, // Required
  "FarmersID": 12345, // Required
  "FarmID": 111, // Required
  "LineCode": "RC", // Required
  "DateFiled": "2026-01-01", // Required
  "TypeOfDocument": 1, // Required
  "CauseOfLoss": "EXAMPLE", // Required
  "DateOfOccurence": "2026-01-01", // Required
  "UID": "UID-001", // Required
  "AreaDamaged": 100, // Required
  "StageOfCultivationATL": null,
  "PercentDamage": null,
  "North": null,
  "South": null,
  "East": null,
  "West": null,
  "ActualDateOfPlanting": "2026-01-01", // Required
  "ExpectedDateOfHarvest": "2026-01-01",
  "SignatureImageLink": "https://example.com/image.png"
}
```

**Response**

```http
HTTP 200 OK
Content-Type: application/json
```

Body: Stored procedure result returned as JSON.

---

### `POST /api/get_claims_rccr`

get Claims RCCR

**Request Body**

```jsonc
{
  "Region": 3, // Required
  "LineCode": "RC", // Required
  "FarmersID": 12345 // Required
}
```

**Response**

```http
HTTP 200 OK
Content-Type: application/json
```

Body: Stored procedure result returned as JSON.

---

### `POST /api/get_claim_rccr_by_uid`

get Claim RCCRBy UID

**Request Body**

```jsonc
{
  "Region": 3, // Required
  "LineCode": "RC", // Required
  "UID": "UID-001" // Required
}
```

**Response**

```http
HTTP 200 OK
Content-Type: application/json
```

Body: Stored procedure result returned as JSON.

---

## Application CLTI

### `POST /api/send_application_to_onprem_clti`

send Application To On Prem CLTI

**Request Body**

```jsonc
{
  "Region": 3, // Required
  "FarmersID": 12345, // Required
  "TypeOfCover": 1, // Required
  "ProductID": 1, // Required
  "AmountOfCover": 100, // Required
  "Premium": 100, // Required
  "AmountOfLoan": 100,
  "TermsOfLoan": null,
  "Age": 1, // Required
  "DiscountRate": 100, // Required
  "NetPremium": 100, // Required
  "BasicPremium": 100, // Required
  "DocStamp": 100, // Required
  "PremiumTax": 100, // Required
  "ServiceFee": 100, // Required
  "WithholdingTax": 100, // Required
  "UID": "UID-001", // Required
  "GrossPremium": 100, // Required
  "Occupation": "EXAMPLE", // Required
  "WorkAddress": "EXAMPLE", // Required
  "DocMA": null,
  "DocHC": null,
  "SignatureImageLink": "https://example.com/image.png",
  "PrimBenFirstName": "EXAMPLE", // Required
  "PrimBenMiddleName": null,
  "PrimBenLastName": "EXAMPLE", // Required
  "PrimBenSuffix": null,
  "PrimBenRelationship": "EXAMPLE", // Required
  "PrimBenBirthday": "1990-01-15", // Required
  "SecBenFirstName": null,
  "SecBenMiddleName": null,
  "SecBenLastName": null,
  "SecBenSuffix": null,
  "SecBenRelationship": null,
  "SecBenBirthday": "1990-01-15",
  "GuardFirstName": null,
  "GuardMiddleName": null,
  "GuardLastName": null,
  "GuardSuffix": null,
  "GuardRelationship": null,
  "GuardBirthday": "1990-01-15",
  "SignatureGuardian": null,
  "IsFarmerFamilyMember": 1,
  "FamilyMemberName": null,
  "FamilyMemberAddress": null,
  "FamilyMemberRelationship": null
}
```

**Response**

```http
HTTP 200 OK
Content-Type: application/json
```

Body: Stored procedure result returned as JSON.

---

### `POST /api/get_applications_clti`

get Applications CLTI

**Request Body**

```jsonc
{
  "Region": 3, // Required
  "FarmersID": 12345, // Required
}
```

**Response**

```http
HTTP 200 OK
Content-Type: application/json
```

Body: Stored procedure result returned as JSON.

---

### `POST /api/get_application_clti_by_uid`

get Application CLTIBy UID

**Request Body**

```jsonc
{
  "Region": 3, // Required
  "UID": "UID-001" // Required
}
```

**Response**

```http
HTTP 200 OK
Content-Type: application/json
```

Body: Stored procedure result returned as JSON.

---

## Claims CLTI

### `POST /api/send_claim_to_onprem_clti`

send Claim To On Prem CLTI

**Request Body**

```jsonc
{
  "Region": 3, // Required
  "TippAppID": 1, // Required
  "FarmersID": 12345, // Required
  "DateFiled": "2026-01-01", // Required
  "ClaimantLastName": "EXAMPLE", // Required
  "ClaimantFirstName": "EXAMPLE", // Required
  "ClaimantMiddleName": null,
  "DateIncident": "2026-01-01", // Required
  "ClaimantRelationship": "EXAMPLE", // Required
  "CauseOfDeathRemarks": null,
  "CauseOfDisabilityRemarks": null,
  "CauseOfDismembermentRemarks": null,
  "CoveredRiskID": 1,
  "CoveredRiskRatesID": 1,
  "UID": "UID-001", // Required
  "SignatureImageLink": "https://example.com/image.png"
}
```

**Response**

```http
HTTP 200 OK
Content-Type: application/json
```

Body: Stored procedure result returned as JSON.

---

### `POST /api/get_claims_clti`

get Claims CLTI

**Request Body**

```jsonc
{
  "Region": 3, // Required
  "FarmersID": 12345, // Required
}
```

**Response**

```http
HTTP 200 OK
Content-Type: application/json
```

Body: Stored procedure result returned as JSON.

---

### `POST /api/get_claim_clti_by_uid`

get Claim CLTIBy UID

**Request Body**

```jsonc
{
  "Region": 3, // Required
  "UID": "UID-001" // Required
}
```

**Response**

```http
HTTP 200 OK
Content-Type: application/json
```

Body: Stored procedure result returned as JSON.

---

## Applications HVC

### `POST /api/get_applications_hvc`

get Applications HVC

**Request Body**

```jsonc
{
  "Region": 3, // Required
  "FarmersID": 12345
}
```

**Response**

```http
HTTP 200 OK
Content-Type: application/json
```

Body: Stored procedure result returned as JSON.

---

### `POST /api/get_application_hvc_by_uid`

get Applications HVCBy UID

**Request Body**

```jsonc
{
  "Region": 3, // Required
  "UID": "UID-001"
}
```

**Response**

```http
HTTP 200 OK
Content-Type: application/json
```

Body: Stored procedure result returned as JSON.

---

## Claims HVC

### `POST /api/get_claims_hvc`

get Claims HVC

**Request Body**

```jsonc
{
  "Region": 3, // Required
  "FarmersID": 12345
}
```

**Response**

```http
HTTP 200 OK
Content-Type: application/json
```

Body: Stored procedure result returned as JSON.

---

### `POST /api/get_claim_hvc_by_uid`

get Claim HVCBy UID

**Request Body**

```jsonc
{
  "Region": 3, // Required
  "UID": "UID-001"
}
```

**Response**

```http
HTTP 200 OK
Content-Type: application/json
```

Body: Stored procedure result returned as JSON.

---

### `POST /api/send_claim_to_onprem_hvc`

send Claim To On Prem HVC

**Request Body**

```jsonc
{
  "Region": 3, // Required
  "LineCode": "RC", // Required
  "TypeOfClaims": "EXAMPLE", // Required
  "FarmersID": 12345, // Required
  "DtFiled": "2026-01-01", // Required
  "DtReceived": "2026-01-01", // Required
  "ReceivedVia": "EXAMPLE", // Required
  "PolicyNo": "EXAMPLE", // Required
  "Lastname": "EXAMPLE", // Required
  "Firstname": "EXAMPLE", // Required
  "MiddleName": null,
  "ClaimantLastname": "EXAMPLE", // Required
  "ClaimantFirstName": "EXAMPLE", // Required
  "ClaimantMiddleName": null,
  "ClaimantContactNo": "09123456789", // Required
  "DtOccurence": "2026-01-01", // Required
  "CauseOfLoss": "EXAMPLE", // Required
  "ProductID": 1, // Required
  "CIRID": 1, // Required
  "AreaDamage": 100, // Required
  "FarmLocation": "EXAMPLE", // Required
  "TagNo": null,
  "CauseOfDeathRemarks": null,
  "StageOfCultivationATL": "EXAMPLE", // Required
  "VarietyID": 1, // Required
  "DegreeOfDamage": 100, // Required
  "ExpectedDateofHarvest": "2026-01-01", // Required
  "CostOfProductionInputsATL": "EXAMPLE", // Required
  "FarmID": 111, // Required
  "UID": "UID-001", // Required
  "ClaimRemarks": null,
  "SignatureImageLink": "https://example.com/image.png", // Required
  "North": null,
  "South": null,
  "East": null,
  "West": null,
  "CauseofDeath": null,
  "NoOfHeads": 100
}
```

**Response**

```http
HTTP 200 OK
Content-Type: application/json
```

Body: Stored procedure result returned as JSON.

---

## Announcements

### `POST /api/get_announcements`

get Announcements

**Request Body**

```jsonc
{
  "Region": 3 // Required
}
```

**Response**

```http
HTTP 200 OK
Content-Type: application/json
```

Body: Stored procedure result returned as JSON.

---

## HVC Application Submit

### `POST /api/send_application_to_onprem_hvc`

send Application To On Prem HVC

**Request Body**

```jsonc
{
  "Region": 3, // Required
  "AppType": "EXAMPLE", // Required
  "FarmerCategory": "EXAMPLE", // Required
  "FarmersID": 12345, // Required
  "FarmID": 111, // Required
  "AreaInsured": 100, // Required
  "FarmStreet": null,
  "FarmBarangay": null,
  "FarmMunicipality": null,
  "FarmProvince": null,
  "North": null,
  "East": null,
  "South": null,
  "West": null,
  "GeorefID": 1,
  "VarietyID": 1, // Required
  "CropType": "EXAMPLE", // Required
  "DtPlanting": "2026-01-01", // Required
  "DtHarvest": "2026-01-01", // Required
  "NoOfTrees": 100, // Required
  "LandCategory": "EXAMPLE", // Required
  "AmountCover": 100, // Required
  "TenurialStatus": "EXAMPLE", // Required
  "Premium": 100, // Required
  "IsFree": 1, // Required
  "UID": "UID-001", // Required
  "ApplicationRemarks": null,
  "PaymentMethod": "EXAMPLE", // Required
  "PaymentMethodNumber": "09123456789", // Required
  "IsDPConsent": 1, // Required
  "FarmerSignature": "https://example.com/image.png", // Required
  "DocIFPB": null,
  "PrimBenFirstName": "EXAMPLE", // Required
  "PrimBenMiddleName": null,
  "PrimBenLastName": "EXAMPLE", // Required
  "PrimBenSuffix": null,
  "PrimBenRelationship": "EXAMPLE", // Required
  "PrimBenBirthday": "1990-01-15", // Required
  "GuardFirstName": null,
  "GuardMiddleName": null,
  "GuardLastName": null,
  "GuardSuffix": null,
  "GuardRelationship": null,
  "GuardBirthday": "1990-01-15",
  "DtEffectivity": "2026-01-01", // Required
  "DtExpiry": "2026-01-01" // Required
}
```

**Response**

```http
HTTP 200 OK
Content-Type: application/json
```

Body: Stored procedure result returned as JSON.

---

## Livestock

### `POST /api/get_claims_livestock`

get Claims Livestock

**Request Body**

```jsonc
{
  "Region": 3, // Required
  "FarmersID": 12345
}
```

**Response**

```http
HTTP 200 OK
Content-Type: application/json
```

Body: Stored procedure result returned as JSON.

---

### `POST /api/get_claim_livestock_by_uid`

get Claim Livestock By UID

**Request Body**

```jsonc
{
  "Region": 3, // Required
  "UID": "UID-001"
}
```

**Response**

```http
HTTP 200 OK
Content-Type: application/json
```

Body: Stored procedure result returned as JSON.

---

### `POST /api/get_applications_livestock`

get Applications Livestock

**Request Body**

```jsonc
{
  "Region": 3, // Required
  "FarmersID": 12345
}
```

**Response**

```http
HTTP 200 OK
Content-Type: application/json
```

Body: Stored procedure result returned as JSON.

---

### `POST /api/get_application_livestock_by_uid`

get Application Livestock By UID

**Request Body**

```jsonc
{
  "Region": 3, // Required
  "UID": "UID-001"
}
```

**Response**

```http
HTTP 200 OK
Content-Type: application/json
```

Body: Stored procedure result returned as JSON.

---

### `POST /api/get_applications_livestock_animals`

get Applications Livestock Animals

**Request Body**

```jsonc
{
  "Region": 3, // Required
  "MobileLogbookID": 1,
  "LogID": 1,
  "FarmersID": 12345
}
```

**Response**

```http
HTTP 200 OK
Content-Type: application/json
```

Body: Stored procedure result returned as JSON.

---

### `POST /api/send_claim_to_onprem_livestock`

send Claim To On Prem Livestock

**Request Body**

```jsonc
{
  "Region": 3, // Required
  "CNoticeID": 1, // Required
  "LineCode": "RC", // Required
  "TypeOfClaims": "EXAMPLE", // Required
  "FarmersID": 12345, // Required
  "DtFiled": "2026-01-01", // Required
  "DtReceived": "2026-01-01", // Required
  "Lastname": "EXAMPLE", // Required
  "Firstname": "EXAMPLE", // Required
  "MiddleName": null,
  "ClaimantLastname": "EXAMPLE", // Required
  "ClaimantFirstName": "EXAMPLE", // Required
  "ClaimantMiddleName": null,
  "ClaimantContactNo": "09123456789", // Required
  "PolicyNo": "EXAMPLE", // Required
  "DtOccurence": "2026-01-01", // Required
  "CauseOfLoss": "EXAMPLE", // Required
  "ProductID": 1, // Required
  "CIRID": 1, // Required
  "TypeOfAnimal": "EXAMPLE", // Required
  "EarTagNo": "EXAMPLE", // Required
  "AgeAtTimeOfApplication": null,
  "AgeAtTimeOfDeath": null,
  "Sex": null,
  "BrandNo": null,
  "NumberOfDeadAnimal": null,
  "Breed": null,
  "ProofOfOwnership": null,
  "PurposeOfAnimal": null,
  "WhenDidAnimalFallSick": null,
  "DiseaseInvolved": null,
  "DtConsultVeterinarian": "2026-01-01",
  "VeterinarianName": null,
  "VeterinarianAddress": null,
  "HowSoonAfterHeWasCalledIn": null,
  "SubsequentVisitDidHeMake": null,
  "GivenAssistanceBeforeVeterinarian": null,
  "ClaimIndemnificationAmount": 100,
  "Stat": null,
  "IsActive": 1,
  "DtAdded": "2026-01-01",
  "AddedByUsrID": 1,
  "DtLastModified": "2026-01-01",
  "LastModifiedByUsrID": 1,
  "NLNo": null,
  "TagNo": null,
  "UID": "UID-001", // Required
  "CIStatus": null,
  "PABSStatus": null,
  "ClaimRemarks": null,
  "DateAdded": "2026-01-01",
  "SignatureImageLink": "https://example.com/image.png", // Required
  "CauseOfDeath": null,
  "causeofDeathRemarks": null,
  "NoOfHeads": 100
}
```

**Response**

```http
HTTP 200 OK
Content-Type: application/json
```

Body: Stored procedure result returned as JSON.

---

### `POST /api/send_application_to_onprem_livestock_animal`

send Application To On Prem Livestock Animal

**Request Body**

```jsonc
{
  "Region": 3, // Required
  "MobileLogbookID": 1, // Required
  "FarmersID": 12345, // Required
  "ProductID": 1, // Required
  "Purpose": "EXAMPLE", // Required
  "EarmarkTagBldgNo": "EXAMPLE", // Required
  "Sex": "EXAMPLE", // Required
  "Age": 1, // Required
  "DtBirth": "1990-01-15", // Required
  "Breed": "EXAMPLE", // Required
  "BasicColor": null,
  "Origin": null,
  "PurchasePriceBookValue": null,
  "InsID": 1,
  "AppID": 1,
  "LogID": 1,
  "TypeOfBroiler": null,
  "AmountCover": 100, // Required
  "GrossPremium": 100,
  "NetPremium": 100,
  "Terms": null,
  "TermsDays": null,
  "HeadCount": null,
  "Unit": null,
  "ClaimsHeadCountBalance": null,
  "IsActive": 1
}
```

**Response**

```http
HTTP 200 OK
Content-Type: application/json
```

Body: Stored procedure result returned as JSON.

---

### `POST /api/send_application_to_onprem_livestock`

send Application To On Prem Livestock

**Request Body**

```jsonc
{
  "Region": 3, // Required
  "MobileLogbookID": 1, // Required
  "LogID": 1,
  "AppType": "EXAMPLE", // Required
  "FarmerCategory": "EXAMPLE", // Required
  "DtOfApplication": "2026-01-01",
  "FarmersID": 12345, // Required
  "GroupID": 1,
  "LIPNo": null,
  "DtEffectivity": "2026-01-01", // Required
  "DtExpiry": "2026-01-01", // Required
  "OrNo": null,
  "DtOR": "2026-01-01",
  "OrAmount": 100,
  "TotalGrossPremium": 100,
  "Discount": null,
  "BasicPremium": 100,
  "DocStamp": 100,
  "PremiumTax": 100,
  "TotalAmountRemitted": 100,
  "TotalNoInsured": null,
  "TotalSumInsured": null,
  "TotalHeadCount": null,
  "Deductible": null,
  "IsActive": 1,
  "DtProd": "2026-01-01",
  "DtVerified": "2026-01-01",
  "VerifiedBy": null,
  "DtAdded": "2026-01-01",
  "AddedByUsrID": 1,
  "DtLastModified": "2026-01-01",
  "LastModifiedByUsrID": 1,
  "ServiceFee": 100,
  "IsFree": 1,
  "UID": "UID-001", // Required
  "PaymentStatus": null,
  "PaymentApprovedByUserID": 1,
  "DtPaymentApproved": "2026-01-01",
  "PaymentRejectByUserID": 1,
  "DtPaymentReject": "2026-01-01",
  "ApplicationStatus": null,
  "PABSStatus": null,
  "ApplicationRemarks": null,
  "PaymentMethod": "EXAMPLE", // Required
  "PaymentMethodNumber": "09123456789",
  "SignatureImageLink": "https://example.com/image.png", // Required
  "DocIFPB": null,
  "PrimBenFirstName": null,
  "PrimBenMiddleName": null,
  "PrimBenLastName": null,
  "PrimBenSuffix": null,
  "PrimBenRelationship": null,
  "PrimBenBirthday": "1990-01-15",
  "GuardFirstName": null,
  "GuardMiddleName": null,
  "GuardLastName": null,
  "GuardSuffix": null,
  "GuardRelationship": null,
  "GuardBirthday": "1990-01-15",
  "Stat": null,
  "TypeCover": null
}
```

**Response**

```http
HTTP 200 OK
Content-Type: application/json
```

Body: Stored procedure result returned as JSON.

---

### `POST /api/livestock_validation`

Livestock Validation

**Request Body**

```jsonc
{
  "Region": 3 // Required
}
```

**Response**

```http
HTTP 200 OK
Content-Type: application/json
```

Body: Stored procedure result returned as JSON.

---

## Proof of Payment

### `POST /api/send_proof_of_payment`

send Proof Of Payment

**Request Body**

```jsonc
{
  "Region": 3, // Required
  "LineCode": "RC", // Required
  "UID": "UID-001", // Required
  "ImageLink": "https://example.com/image.png" // Required
}
```

**Response**

```http
HTTP 200 OK
Content-Type: application/json
```

Body: Stored procedure result returned as JSON.

---

## QR Password Reset

### `POST /api/send_qr_password_reset`

send QRCode

**Request Body**

```jsonc
{
  "Region": 3, // Required
  "FarmersID": "12345" // Required
}
```

**Response**

```http
HTTP 200 OK
Content-Type: application/json
```

Body: Stored procedure result returned as JSON.

---

## PCIC Accounts

### `POST /api/get_pcic_accounts`

get PCICAccounts

**Request Body**

```jsonc
{
  "Region": 3 // Required
}
```

**Response**

```http
HTTP 200 OK
Content-Type: application/json
```

Body: Stored procedure result returned as JSON.

---

## Validations

### `POST /api/get_insured_area`

get Insured Area

**Request Body**

```jsonc
{
  "Region": 3, // Required
  "FarmID": 111, // Required
  "InceptionDate": "2026-01-01", // Required
  "HarvestDate": "2026-01-01" // Required
}
```

**Response**

```http
HTTP 200 OK
Content-Type: application/json
```

Body: Stored procedure result returned as JSON.

---

### `POST /api/check_existing_covers`

check Existing Covers

**Request Body**

```jsonc
{
  "Region": 3, // Required
  "FarmersID": 12345, // Required
  "InceptionDate": "2026-01-01", // Required
  "HarvestDate": "2026-01-01" // Required
}
```

**Response**

```http
HTTP 200 OK
Content-Type: application/json
```

Body: Stored procedure result returned as JSON.

---

### `POST /api/clti_computation_adss`

CLTIComputation ADSS

**Request Body**

```jsonc
{
  "Region": 3, // Required
  "AmountOfCover": 100, // Required
  "TermType": 1 // Required
}
```

**Response**

```http
HTTP 200 OK
Content-Type: application/json
```

Body: Stored procedure result returned as JSON.

---

### `POST /api/rice_validation`

Rice Validation

**Request Body**

```jsonc
{
  "Region": 3 // Required
}
```

**Response**

```http
HTTP 200 OK
Content-Type: application/json
```

Body: Stored procedure result returned as JSON.

---

### `POST /api/hvc_validation`

HVCValidation

**Request Body**

```jsonc
{
  "Region": 3 // Required
}
```

**Response**

```http
HTTP 200 OK
Content-Type: application/json
```

Body: Stored procedure result returned as JSON.

---

### `POST /api/get_total_sum_insured_clti`

Get Total Sum Insured CLTI

**Request Body**

```jsonc
{
  "Region": 3, // Required
  "FarmersID": 12345, // Required
  "EffectivityDate": "2026-01-01", // Required
  "ExpiryDate": "2026-01-01" // Required
}
```

**Response**

```http
HTTP 200 OK
Content-Type: application/json
```

Body: Stored procedure result returned as JSON.

---

### `POST /api/clti_validation`

CLTIValidation

**Request Body**

```jsonc
{
  "Region": 3 // Required
}
```

**Response**

```http
HTTP 200 OK
Content-Type: application/json
```

Body: Stored procedure result returned as JSON.

---

## Final Notes

- `Region` is required in every request body.
- Protected endpoints need both the API key and JWT token.
- Successful calls return HTTP 200 with JSON data from the underlying stored procedure.
