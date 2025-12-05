import multer from "multer";
import path from "node:path";
import fs from "node:fs";
import { fileTypeFromBuffer } from "file-type";

export const fileValidation = async (req, res, next) => {
  try {
    const filePath = req.file.path;
    const buffer = fs.readFileSync(filePath);
    const type = await fileTypeFromBuffer(buffer);
    const allowedTypes = ["image/jpeg", "image/png"];

    if (!type || !allowedTypes.includes(type.mime))
      return next(new Error("Invalid file type"));
    return next();
  } catch (error) {
    return next(new Error("Internal server error"));
  }
};

export const localUploadMulter = ({ 
    customPath = "general",
    validation = [], 
}) => {
    const basePath = `uploads/${customPath}`;
    const storage = multer.diskStorage({
        destination: (req, file, cb) => {
            let userBasePath = basePath;
            if (req.user?._id) userBasePath += `/${req.user._id}`;
            const fullPath = path.resolve(`./src/${userBasePath}`);
            if(!fs.existsSync(fullPath)) fs.mkdirSync(fullPath, { recursive: true });
            cb(null, fullPath);
    },

    filename: (req, file, cb) => {
        const uniqueSuffix =
            Date.now() +
            "-" +
            Math.round(Math.random() * 1e9) +
            "-" +
            file.originalname;
            file.finalPath = `${basePath}/${req.user._id}/${uniqueSuffix}`;
            cb(null, uniqueSuffix);
    },
    });

    const fileFilter = (req, file, cb) => {
        if (validation.includes(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new Error("Invalid file type"), false);
        }
    };

    const upload = multer({ storage, fileFilter });

    return (req, res, next) => {
  upload.single("file")(req, res, async (err) => {
    if (err) return next(err);

    if (!req.file) return next();

    return fileValidation(req, res, next);
    });
    };
};