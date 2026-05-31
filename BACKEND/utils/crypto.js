const crypto = require('crypto');

const ALGORITHM = 'aes-256-cbc';

function getRawSecret() {
    return process.env.SECRET_KEY || process.env.JWT_SECRET || 'hotel-management-dev-secret-key';
}

function getModernKey() {
    return crypto
        .createHash('sha256')
        .update(String(getRawSecret()))
        .digest();
}

function getLegacyKey() {
    const rawSecret = String(getRawSecret());

    if (rawSecret.length === 32) {
        return Buffer.from(rawSecret);
    }

    if (rawSecret.length === 64) {
        const hexBuffer = Buffer.from(rawSecret, 'hex');

        if (hexBuffer.length === 32) {
            return hexBuffer;
        }
    }

    return null;
}

function tryDecryptWithKey(encryptedData, key) {
    if (!key) return null;

    try {
        const [ivHex, encryptedText] = String(encryptedData).split(':');
        const iv = Buffer.from(ivHex, 'hex');

        const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);

        let decrypted = decipher.update(encryptedText, 'hex', 'utf8');
        decrypted += decipher.final('utf8');

        return decrypted;
    } catch (error) {
        return null;
    }
}

const encrypt = (text) => {
    if (text === undefined || text === null || text === '') return text;

    try {
        const iv = crypto.randomBytes(16);
        const cipher = crypto.createCipheriv(ALGORITHM, getModernKey(), iv);

        let encrypted = cipher.update(String(text), 'utf8', 'hex');
        encrypted += cipher.final('hex');

        return `${iv.toString('hex')}:${encrypted}`;
    } catch (error) {
        console.error(`Lỗi mã hoá dữ liệu: ${error.message}`);
        return text;
    }
};

const decrypt = (encryptedData) => {
    if (!encryptedData || !String(encryptedData).includes(':')) {
        return encryptedData;
    }

    const modernResult = tryDecryptWithKey(encryptedData, getModernKey());

    if (modernResult !== null) {
        return modernResult;
    }

    const legacyResult = tryDecryptWithKey(encryptedData, getLegacyKey());

    if (legacyResult !== null) {
        return legacyResult;
    }

    console.error('Không giải mã được dữ liệu. Kiểm tra SECRET_KEY trong file .env có đúng với lúc mã hóa ban đầu không.');

    return encryptedData;
};

const hashValue = (value) => {
    if (value === undefined || value === null || value === '') return '';

    return crypto
        .createHash('sha256')
        .update(String(value).trim())
        .digest('hex'); 
};

module.exports = {
    encrypt,
    decrypt,
    hashValue
};