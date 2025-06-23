# Mobile App Customer Registration API Guide

## Enhanced Supabase Auth Integration

The registration API now provides complete Supabase Auth integration, creating both database records and authentication users for seamless mobile app experiences. Each registered user receives a unique Supabase user ID that serves as the primary key across all systems, ensuring data consistency and security.

### Features
- **Supabase Auth User Creation** - Secure authentication with UUID-based IDs
- **Database Customer Records** - Linked to Supabase user via UUID
- **Profile Record Creation** - For authentication consistency
- **Activity Logging** - For admin tracking and analytics
- **Comprehensive Field Support** - Demographic info, preferences, and consent tracking

## Base URL
```
https://fb317e01-dcdc-4043-ad6e-1b53612054c4-00-1i1wpm7t77z71.riker.replit.dev
```

## API Endpoints

### 1. Get Registration Form Options
**GET** `/api/shop/registration-options`

Returns dropdown options for the registration form.

**Response:**
```json
{
  "ageGroups": [
    {"value": "under-18", "label": "Under 18"},
    {"value": "18-24", "label": "18-24"},
    {"value": "25-34", "label": "25-34"},
    {"value": "35-44", "label": "35-44"},
    {"value": "45-54", "label": "45-54"},
    {"value": "55-64", "label": "55-64"},
    {"value": "65-plus", "label": "65+"}
  ],
  "languages": [
    {"value": "en", "label": "English"},
    {"value": "es", "label": "Spanish"},
    {"value": "fr", "label": "French"},
    {"value": "de", "label": "German"},
    {"value": "it", "label": "Italian"},
    {"value": "pt", "label": "Portuguese"},
    {"value": "ja", "label": "Japanese"},
    {"value": "ko", "label": "Korean"},
    {"value": "zh", "label": "Chinese"}
  ],
  "genders": [
    {"value": "male", "label": "Male"},
    {"value": "female", "label": "Female"},
    {"value": "non-binary", "label": "Non-binary"},
    {"value": "prefer-not-to-say", "label": "Prefer not to say"}
  ],
  "months": [
    {"value": "01", "label": "January"},
    {"value": "02", "label": "February"},
    {"value": "03", "label": "March"},
    {"value": "04", "label": "April"},
    {"value": "05", "label": "May"},
    {"value": "06", "label": "June"},
    {"value": "07", "label": "July"},
    {"value": "08", "label": "August"},
    {"value": "09", "label": "September"},
    {"value": "10", "label": "October"},
    {"value": "11", "label": "November"},
    {"value": "12", "label": "December"}
  ]
}
```

### 2. Check Email Availability
**POST** `/api/shop/check-email`

Validates if an email address is available for registration.

**Request Body:**
```json
{
  "email": "user@example.com"
}
```

**Response (Available):**
```json
{
  "available": true,
  "message": "Email available"
}
```

**Response (Already Registered):**
```json
{
  "available": false,
  "message": "Email already registered"
}
```

### 3. Customer Registration
**POST** `/api/shop/register`

Creates a new customer account with comprehensive profile data.

**Required Fields:**
- `firstName` (string)
- `lastName` (string)
- `email` (string)
- `password` (string)
- `termsAccepted` (boolean) - must be true

**Optional Fields:**
- `ageGroup` (string) - one of the age group values from options API
- `languagePreference` (string) - defaults to "en"
- `birthMonth` (string) - "01" to "12"
- `birthDay` (string) - "01" to "31"
- `gender` (string) - one of the gender values from options API
- `referrer` (string) - how they found the app
- `privacyPolicyAccepted` (boolean) - defaults to false
- `dataCollectionConsent` (boolean) - defaults to false
- `marketingConsent` (boolean) - defaults to false
- `emailNotifications` (boolean) - defaults to false
- `mobileAppPush` (boolean) - defaults to false

**Request Example:**
```json
{
  "firstName": "John",
  "lastName": "Doe",
  "email": "john.doe@example.com",
  "password": "SecurePassword123!",
  "ageGroup": "25-34",
  "languagePreference": "en",
  "birthMonth": "03",
  "birthDay": "15",
  "gender": "male",
  "referrer": "search_engine",
  "termsAccepted": true,
  "privacyPolicyAccepted": true,
  "dataCollectionConsent": true,
  "marketingConsent": false,
  "emailNotifications": true,
  "mobileAppPush": false
}
```

**Success Response (201):**
```json
{
  "message": "Registration successful",
  "customer": {
    "id": 1,
    "firstName": "John",
    "lastName": "Doe",
    "name": "John Doe",
    "email": "john.doe@example.com",
    "ageGroup": "25-34",
    "languagePreference": "en",
    "gender": "male",
    "marketingConsent": false,
    "createdAt": "2025-06-23T05:27:04.361Z"
  }
}
```

## Error Responses

### Missing Required Fields (400)
```json
{
  "message": "Missing required fields: firstName, lastName, email, password"
}
```

### Terms Not Accepted (400)
```json
{
  "message": "Terms and conditions must be accepted"
}
```

### Email Already Exists (409)
```json
{
  "message": "Customer with this email already exists"
}
```

### Validation Errors (400)
```json
{
  "message": "Validation failed",
  "errors": [
    {
      "field": "email",
      "message": "Invalid email format"
    }
  ]
}
```

### Server Error (500)
```json
{
  "message": "Registration failed"
}
```

## Implementation Notes

### Password Security
- Passwords are automatically hashed using bcrypt with salt rounds of 10
- Store only the hash in the database, never plain text passwords

### Email Handling
- Email addresses are automatically converted to lowercase and trimmed
- Unique constraint prevents duplicate registrations

### Data Validation
- Age groups, languages, and genders must match the predefined options
- Birth months should be in "01" to "12" format
- Birth days should be in "01" to "31" format

### Activity Logging
- Successful registrations are automatically logged in the system activity feed
- Includes customer email and registration timestamp

## Example Mobile App Integration

### Swift (iOS)
```swift
struct RegistrationRequest: Codable {
    let firstName: String
    let lastName: String
    let email: String
    let password: String
    let ageGroup: String?
    let languagePreference: String?
    let birthMonth: String?
    let birthDay: String?
    let gender: String?
    let referrer: String?
    let termsAccepted: Bool
    let privacyPolicyAccepted: Bool?
    let dataCollectionConsent: Bool?
    let marketingConsent: Bool?
    let emailNotifications: Bool?
    let mobileAppPush: Bool?
}

func registerCustomer(request: RegistrationRequest) async throws -> CustomerResponse {
    let url = URL(string: "https://your-domain.replit.dev/api/shop/register")!
    var urlRequest = URLRequest(url: url)
    urlRequest.httpMethod = "POST"
    urlRequest.setValue("application/json", forHTTPHeaderField: "Content-Type")
    urlRequest.httpBody = try JSONEncoder().encode(request)
    
    let (data, response) = try await URLSession.shared.data(for: urlRequest)
    
    guard let httpResponse = response as? HTTPURLResponse else {
        throw NetworkError.invalidResponse
    }
    
    if httpResponse.statusCode == 201 {
        return try JSONDecoder().decode(CustomerResponse.self, from: data)
    } else {
        let errorResponse = try JSONDecoder().decode(ErrorResponse.self, from: data)
        throw NetworkError.registrationFailed(errorResponse.message)
    }
}
```

### Kotlin (Android)
```kotlin
data class RegistrationRequest(
    val firstName: String,
    val lastName: String,
    val email: String,
    val password: String,
    val ageGroup: String? = null,
    val languagePreference: String? = "en",
    val birthMonth: String? = null,
    val birthDay: String? = null,
    val gender: String? = null,
    val referrer: String? = null,
    val termsAccepted: Boolean,
    val privacyPolicyAccepted: Boolean? = false,
    val dataCollectionConsent: Boolean? = false,
    val marketingConsent: Boolean? = false,
    val emailNotifications: Boolean? = false,
    val mobileAppPush: Boolean? = false
)

class RegistrationService {
    private val client = OkHttpClient()
    private val gson = Gson()
    
    suspend fun registerCustomer(request: RegistrationRequest): CustomerResponse {
        val json = gson.toJson(request)
        val requestBody = json.toRequestBody("application/json".toMediaType())
        
        val httpRequest = Request.Builder()
            .url("https://your-domain.replit.dev/api/shop/register")
            .post(requestBody)
            .build()
            
        val response = client.newCall(httpRequest).execute()
        
        return if (response.isSuccessful) {
            gson.fromJson(response.body?.string(), CustomerResponse::class.java)
        } else {
            val errorResponse = gson.fromJson(response.body?.string(), ErrorResponse::class.java)
            throw RegistrationException(errorResponse.message)
        }
    }
}
```

## Testing

The API has been tested with various scenarios:
- ✅ Successful registration with all fields
- ✅ Successful registration with only required fields
- ✅ Email availability checking
- ✅ Duplicate email prevention
- ✅ Missing required fields validation
- ✅ Terms acceptance validation
- ✅ Password hashing and security
- ✅ Activity logging

## Support

For API issues or questions, contact the development team or check the application logs for detailed error information.