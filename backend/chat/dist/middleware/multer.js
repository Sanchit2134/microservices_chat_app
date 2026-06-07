import multer from 'multer';
import { CloudinaryStorage } from 'multer-storage-cloudinary';
import cloudinary from '../config/cloudinary.js';
const storage = new CloudinaryStorage({
    cloudinary: cloudinary,
    params: {
        folder: 'chat_images',
        allowed_formats: ['jpg', 'jpeg', 'png', 'gif', 'webp'],
        transformation: [{ width: 800, height: 800, crop: 'limit' },
            { quality: 'auto' }
        ],
    }
});
export const upload = multer({ storage,
    limits: { fileSize: 20 * 1024 * 1024 }, // 20MB limit
    fileFilter: (req, file, cb) => {
        if (file.mimetype.startsWith('image/')) {
            cb(null, true);
        }
        else {
            // Multer's fileFilter callback typing can be overly strict depending on
            // installed @types/multer versions; cast to keep intended runtime behavior.
            cb(new Error('Only image files are allowed!'), false);
        }
    }
});
//# sourceMappingURL=multer.js.map