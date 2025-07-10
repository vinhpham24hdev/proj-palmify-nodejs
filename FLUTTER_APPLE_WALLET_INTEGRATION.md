# Flutter Apple Wallet Integration Guide

This guide shows how to integrate the Apple Wallet API endpoints into your Flutter application for generating and downloading membership passes.

## Prerequisites

1. iOS device or simulator (Apple Wallet only works on iOS)
2. Flutter project with HTTP client (dio or http package)
3. Valid JWT authentication token from your backend
4. iOS deployment target 10.0 or higher

## Required Dependencies

Add these to your `pubspec.yaml`:

```yaml
dependencies:
  flutter:
    sdk: flutter
  dio: ^5.3.2  # or http: ^1.1.0
  path_provider: ^2.1.1
  share_plus: ^7.2.1
  permission_handler: ^11.0.1
```

## Flutter Implementation

### 1. API Service Class

Create a service class to handle Apple Wallet API calls:

```dart
// lib/services/apple_wallet_service.dart
import 'package:dio/dio.dart';
import 'package:path_provider/path_provider.dart';
import 'package:share_plus/share_plus.dart';
import 'dart:io';

class AppleWalletService {
  final Dio _dio;
  final String baseUrl;
  
  AppleWalletService({
    required this.baseUrl,
    required String authToken,
  }) : _dio = Dio(BaseOptions(
    baseUrl: baseUrl,
    headers: {
      'Authorization': 'Bearer $authToken',
      'Content-Type': 'application/json',
    },
  ));

  // Get membership status
  Future<Map<String, dynamic>> getMembershipStatus() async {
    try {
      final response = await _dio.get('/api/wallet/membership-status');
      return response.data;
    } catch (e) {
      throw Exception('Failed to get membership status: $e');
    }
  }

  // Generate and download membership pass
  Future<String> downloadMembershipPass() async {
    try {
      final response = await _dio.get(
        '/api/wallet/membership-pass',
        options: Options(responseType: ResponseType.bytes),
      );
      
      // Save pass to temporary directory
      final tempDir = await getTemporaryDirectory();
      final fileName = 'membership_pass_${DateTime.now().millisecondsSinceEpoch}.pkpass';
      final file = File('${tempDir.path}/$fileName');
      
      await file.writeAsBytes(response.data);
      
      return file.path;
    } catch (e) {
      throw Exception('Failed to download membership pass: $e');
    }
  }

  // Share pass file to Apple Wallet
  Future<void> shareMembershipPass() async {
    try {
      final passPath = await downloadMembershipPass();
      
      // Share the .pkpass file
      await Share.shareXFiles(
        [XFile(passPath)],
        subject: 'Add to Apple Wallet',
        text: 'Add your membership card to Apple Wallet',
      );
    } catch (e) {
      throw Exception('Failed to share membership pass: $e');
    }
  }

  // Get all customer passes
  Future<List<Map<String, dynamic>>> getCustomerPasses() async {
    try {
      final response = await _dio.get('/api/wallet/passes');
      return List<Map<String, dynamic>>.from(response.data);
    } catch (e) {
      throw Exception('Failed to get customer passes: $e');
    }
  }

  // Download specific pass by serial number
  Future<String> downloadPassBySerial(String serialNumber) async {
    try {
      final response = await _dio.get(
        '/api/wallet/membership-pass/download/$serialNumber',
        options: Options(responseType: ResponseType.bytes),
      );
      
      final tempDir = await getTemporaryDirectory();
      final fileName = 'pass_$serialNumber.pkpass';
      final file = File('${tempDir.path}/$fileName');
      
      await file.writeAsBytes(response.data);
      
      return file.path;
    } catch (e) {
      throw Exception('Failed to download pass: $e');
    }
  }
}
```

### 2. Apple Wallet Widget

Create a widget to display Apple Wallet functionality:

```dart
// lib/widgets/apple_wallet_widget.dart
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import '../services/apple_wallet_service.dart';

class AppleWalletWidget extends StatefulWidget {
  final String authToken;
  final String baseUrl;

  const AppleWalletWidget({
    Key? key,
    required this.authToken,
    required this.baseUrl,
  }) : super(key: key);

  @override
  State<AppleWalletWidget> createState() => _AppleWalletWidgetState();
}

class _AppleWalletWidgetState extends State<AppleWalletWidget> {
  late AppleWalletService _walletService;
  bool _isLoading = false;
  Map<String, dynamic>? _membershipStatus;
  List<Map<String, dynamic>> _passes = [];

  @override
  void initState() {
    super.initState();
    _walletService = AppleWalletService(
      baseUrl: widget.baseUrl,
      authToken: widget.authToken,
    );
    _loadMembershipStatus();
    _loadPasses();
  }

  Future<void> _loadMembershipStatus() async {
    try {
      setState(() => _isLoading = true);
      final status = await _walletService.getMembershipStatus();
      setState(() => _membershipStatus = status);
    } catch (e) {
      _showError('Failed to load membership status: $e');
    } finally {
      setState(() => _isLoading = false);
    }
  }

  Future<void> _loadPasses() async {
    try {
      final passes = await _walletService.getCustomerPasses();
      setState(() => _passes = passes);
    } catch (e) {
      _showError('Failed to load passes: $e');
    }
  }

  Future<void> _addToWallet() async {
    try {
      setState(() => _isLoading = true);
      await _walletService.shareMembershipPass();
      _showSuccess('Pass shared successfully! Tap to add to Apple Wallet.');
    } catch (e) {
      _showError('Failed to add to wallet: $e');
    } finally {
      setState(() => _isLoading = false);
    }
  }

  void _showError(String message) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text(message), backgroundColor: Colors.red),
    );
  }

  void _showSuccess(String message) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text(message), backgroundColor: Colors.green),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Card(
      margin: const EdgeInsets.all(16),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Icon(Icons.account_balance_wallet, size: 24),
                const SizedBox(width: 8),
                const Text(
                  'Apple Wallet',
                  style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
                ),
              ],
            ),
            const SizedBox(height: 16),
            
            if (_isLoading)
              const Center(child: CircularProgressIndicator())
            else ...[
              // Membership Status
              if (_membershipStatus != null) ...[
                Container(
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(
                    color: Colors.blue.shade50,
                    borderRadius: BorderRadius.circular(8),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'Membership Level: ${_membershipStatus!['membershipLevel']}',
                        style: const TextStyle(fontWeight: FontWeight.bold),
                      ),
                      Text('Total Spent: \$${_membershipStatus!['totalSpent']}'),
                      Text('Reward Points: ${_membershipStatus!['totalPoints']}'),
                    ],
                  ),
                ),
                const SizedBox(height: 16),
              ],
              
              // Add to Wallet Button
              SizedBox(
                width: double.infinity,
                child: ElevatedButton.icon(
                  onPressed: _addToWallet,
                  icon: const Icon(Icons.add_to_home_screen),
                  label: const Text('Add to Apple Wallet'),
                  style: ElevatedButton.styleFrom(
                    backgroundColor: Colors.black,
                    foregroundColor: Colors.white,
                    padding: const EdgeInsets.symmetric(vertical: 12),
                  ),
                ),
              ),
              
              const SizedBox(height: 16),
              
              // Existing Passes
              if (_passes.isNotEmpty) ...[
                const Text(
                  'Your Passes',
                  style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
                ),
                const SizedBox(height: 8),
                ListView.builder(
                  shrinkWrap: true,
                  physics: const NeverScrollableScrollPhysics(),
                  itemCount: _passes.length,
                  itemBuilder: (context, index) {
                    final pass = _passes[index];
                    return ListTile(
                      leading: const Icon(Icons.credit_card),
                      title: Text(pass['description'] ?? 'Membership Pass'),
                      subtitle: Text('Serial: ${pass['serialNumber']}'),
                      trailing: IconButton(
                        icon: const Icon(Icons.download),
                        onPressed: () async {
                          try {
                            final path = await _walletService.downloadPassBySerial(
                              pass['serialNumber'],
                            );
                            _showSuccess('Pass downloaded successfully!');
                          } catch (e) {
                            _showError('Failed to download pass: $e');
                          }
                        },
                      ),
                    );
                  },
                ),
              ],
            ],
          ],
        ),
      ),
    );
  }
}
```

### 3. Usage Example

Use the widget in your Flutter app:

```dart
// lib/screens/profile_screen.dart
import 'package:flutter/material.dart';
import '../widgets/apple_wallet_widget.dart';

class ProfileScreen extends StatelessWidget {
  final String authToken;
  
  const ProfileScreen({Key? key, required this.authToken}) : super(key: key);

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Profile'),
      ),
      body: SingleChildScrollView(
        child: Column(
          children: [
            // Your existing profile content
            
            // Apple Wallet integration
            AppleWalletWidget(
              authToken: authToken,
              baseUrl: 'https://your-app.replit.app', // Replace with your API URL
            ),
            
            // Other profile sections
          ],
        ),
      ),
    );
  }
}
```

## Platform-Specific Configuration

### iOS Configuration

Add these permissions to your `ios/Runner/Info.plist`:

```xml
<key>NSPhotoLibraryUsageDescription</key>
<string>This app needs access to save Apple Wallet passes</string>
<key>NSDocumentDirectoryUsageDescription</key>
<string>This app needs access to save Apple Wallet passes</string>
```

### Android Configuration

While Apple Wallet is iOS-only, you can show appropriate messaging:

```dart
// lib/utils/platform_utils.dart
import 'dart:io';

class PlatformUtils {
  static bool get isAppleWalletSupported => Platform.isIOS;
  
  static void showAppleWalletUnsupported(BuildContext context) {
    if (!isAppleWalletSupported) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Apple Wallet is only available on iOS devices'),
        ),
      );
    }
  }
}
```

## Error Handling

Handle common errors gracefully:

```dart
// lib/utils/error_handler.dart
class WalletErrorHandler {
  static String getErrorMessage(dynamic error) {
    if (error.toString().contains('401')) {
      return 'Authentication failed. Please log in again.';
    } else if (error.toString().contains('404')) {
      return 'Membership not found. Please contact support.';
    } else if (error.toString().contains('500')) {
      return 'Server error. Please try again later.';
    } else {
      return 'An unexpected error occurred. Please try again.';
    }
  }
}
```

## Advanced Features

### Custom Pass Design

The backend already generates passes with:
- Membership level and customer name
- Reward points and total spent
- QR code for identification
- Membership benefits
- Location-based relevance

### Pass Updates

The system supports pass updates through Apple's web service. When customer data changes, passes will automatically update on the device.

### Testing

Test on a physical iOS device for the best experience:

1. Generate a pass using the Flutter app
2. Share the .pkpass file
3. Tap "Add to Apple Wallet"
4. Verify the pass appears in the Wallet app

## API Endpoints Summary

Your Flutter app will use these endpoints:

- `GET /api/wallet/membership-status` - Get membership info
- `GET /api/wallet/membership-pass` - Generate and download pass
- `GET /api/wallet/passes` - List customer passes
- `GET /api/wallet/membership-pass/download/:serialNumber` - Download specific pass

All endpoints require JWT authentication in the Authorization header.

## Security Considerations

1. Store JWT tokens securely using flutter_secure_storage
2. Implement token refresh logic
3. Validate SSL certificates in production
4. Handle authentication failures gracefully

The Apple Wallet integration is now fully functional and ready for your Flutter app!