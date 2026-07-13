using System.Security.Cryptography;

namespace ValstineStudio.Api.Helpers;

public static class HashingManager
{
    private const int SaltSize = 16;
    private const int HashSize = 32;
    private const int DefaultIterations = 100_000;

    public static string Hash(string password, int iterations = DefaultIterations)
    {
        var salt = RandomNumberGenerator.GetBytes(SaltSize);
        var hash = Rfc2898DeriveBytes.Pbkdf2(password, salt, iterations, HashAlgorithmName.SHA256, HashSize);

        var hashBytes = new byte[SaltSize + HashSize];
        Buffer.BlockCopy(salt, 0, hashBytes, 0, SaltSize);
        Buffer.BlockCopy(hash, 0, hashBytes, SaltSize, HashSize);

        return $"$V1${iterations}${Convert.ToBase64String(hashBytes)}";
    }

    public static bool Verify(string password, string hashedPassword)
    {
        var parts = hashedPassword.Split('$', StringSplitOptions.RemoveEmptyEntries);
        if (parts.Length != 3 || parts[0] != "V1")
            throw new NotSupportedException("Unsupported hash format.");

        var iterations = int.Parse(parts[1]);
        var hashBytes = Convert.FromBase64String(parts[2]);
        if (hashBytes.Length != SaltSize + HashSize)
            return false;

        var salt = hashBytes[..SaltSize];
        var expectedHash = hashBytes[SaltSize..];
        var actualHash = Rfc2898DeriveBytes.Pbkdf2(password, salt, iterations, HashAlgorithmName.SHA256, HashSize);

        return CryptographicOperations.FixedTimeEquals(actualHash, expectedHash);
    }
}
