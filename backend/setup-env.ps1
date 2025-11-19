# PowerShell script to set up .env file with Firebase credentials
# Run this script: .\setup-env.ps1

$envContent = @"
# Server Configuration
PORT=5000
FRONTEND_URL=http://localhost:5173

# Database Configuration
# Replace with your PostgreSQL connection string
DATABASE_URL=postgresql://user:password@localhost:5432/weee_db

# JWT Configuration
# Generate secure random strings for production
JWT_SECRET=your-super-secret-jwt-key-change-in-production
JWT_REFRESH_SECRET=your-super-secret-refresh-jwt-key-change-in-production
JWT_ACCESS_EXPIRY=15m
JWT_REFRESH_EXPIRY=7d

# Firebase Configuration
FIREBASE_PROJECT_ID=weee-da6c7
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-fbsvc@weee-da6c7.iam.gserviceaccount.com
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\\nMIIEvQIBADANBgkqhkiG9w0BAQEFAASCBKcwggSjAgEAAoIBAQC+E4gs9prMkP7C\\nLNAuhhjYdd4NxUyXmWHDya+8FKtXH2bii3d69mZ+U6tk8cm7+zzfddGp2NmtU+W\\nkOEujO/QPLYmNWjh9k9xBLHeH6gzafvYY5ZLws6mctFxHh15UBv7OcDSc5X6Ss0n\\nVSqu8Fme+Ny5mqtffBB9lMCjszH11B0BPP9Apk7XJq7SxI986tF2P6BBL24ppHeq\\nhh/k4OBhKg9j+K5YUen9s/RhUGaLT7Qp79p4dfyYtcuQ3Rkfe9rvByb6O3AVzw9f\\n1+AjynBj37roPbj/Nhiwumu5IXMy6WPi8UIQNgTrajZWh8d2di+B6bVz6vbTPxAc\\nXCkdjzapAgMBAAECggEAAhrVcpIEhbof3HOoUZeg34JROSXYGITIuE5tpVIBPLzy\\ndgscUDBZx4WI9cenmzBSPgqSELWX0Ka2nV0J5a/LfMXWm/xvPeT36MiS+u5B52N8\\nD9QCfQ9gAv9Nlp6hkjI+oXFKAfkkD8EHwLxi+UBpBO0xHIkNemd7Ni0ohJYYl0MZ\\nysCAyUFcwJymqT5GbUzHXPUubfJaBop9XLsr7VWH2B58k5rlgewAFLo9ggmvxScz\\nYYC5ms/1ZFkm6qLt8r5QK9ooASdztt5s4g6N+deIvaRsd6MaW0J+Fwfs23fk55aU\\n4SKEyFoKM51fXrUWnQmXBnOhQwAZTAQwd+OrMkVFgQKBgQDry1qmPkfuSpRCJWTL\\nJVoGi6mV/iSiocTG5rWY0A4i1KiQCuW2YJx+O7kClxRM36oICT0NiftpW3VRACqq\\ny+wUr4f43saJsi4rCuHRojZMWonzpOgKyhUx9rsrha93oOiHzlJuyMH5sWzYw9P/\\nL/4MVSI3Beg6OPWv6/FN6TOx2QKBgQDOXUGHTf9Co3yWBK+jA0g2iKZ7k93xBjNs\\nKEnFBNomPyMRYtD2+TJ0IJii/ySIppc2s9qXWTo02cbpRmKhr8spog4P6vgKex4D\\nXTVpaGK16pZ8O/ND/4giMEqFpmaoyunEGO/8oOwCDHFchMiLp3fDNlxsWG4PZOHI\\n9cfS2yvZUQKBgGgEsn2p9fNyJQs1EczoMlm23N4VWjYAZR1Vg4DhL4tAAwhgNkwJ\\nPKAXWpuA6GytMoYPBUbmuukUdqGAEFJ+WSwa70HjjPQLjYBhcZMYGxn9yuOXuOGh\\nmk4LSTB+7hQ5ALuAUi8bEy9CjQDnCquFkW4BVHGvgm3E2OV9kVrMaIipAoGBAIIy\\njBlVuGrOwtfTdQygEXt2k7L8A9cBVogykvheq1PeGb3qXnSznIVv211bJC2jDVxR\\n9OPwQ6z8iWa8JZZlVwSZXc3lLUFPlAwDTqOGXGDx9KfFGyIXokgPt7TC25o7C2nR\\nYfg9fyl7uDnq/Kw/qGvdbEpfMHE98MXda4k5Bl1BAoGAY0yRHOxRCI9gdwn2JL+M\\n3LQmH06gY7/Lz7d9Fz7uzZg3fFRUJviHe7ffcKIfrUaZgpp0XPj5eXAR/qsmGyeP\\nGUHA+9Kj27tJ1oiMmhCy4z6UBGFA8zdNKOLTRQYznxrsNopXHdSeAq2RmNUUlB0Y\\nkXJoNR3FBkCyMJriz939tPg=\\n-----END PRIVATE KEY-----"
"@

$envContent | Out-File -FilePath ".env" -Encoding utf8 -NoNewline
Write-Host "✅ .env file created/updated with Firebase credentials"
Write-Host "⚠️  Remember to update DATABASE_URL and JWT secrets for production!"

