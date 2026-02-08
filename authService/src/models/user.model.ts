import mongoose, { Document, Schema } from "mongoose";
import validator from "validator";
import bcrypt from "bcrypt";
import jwt, { JwtPayload, Secret, SignOptions } from "jsonwebtoken";

export interface IUser extends Document {
    emailId: string;
    password: string;
    name: string;
    validatePassword(password: string): Promise<boolean>;
    generateJwt(): string;
}

interface DecodedToken extends JwtPayload {
    sub: string;
}

const userSchema = new Schema<IUser>(
    {
        emailId: {
            type: String,
            required: true,
            unique: true,
            trim: true,
            lowercase: true,
            validate(value: string) {
                if (!validator.isEmail(value)) {
                    throw new Error("Invalid email");
                }
            }
        },
        password: {
            type: String,
            required: true,
            validate(value: string) {
                if (!validator.isStrongPassword(value)) {
                    throw new Error("Password is not strong");
                }
            }
        },
        name: {
            type: String,
            required: true,
            trim: true
        }
    },
    { timestamps: true }
);

userSchema.pre("save", async function () {
    if (!this.isModified("password")) return;
    this.password = await bcrypt.hash(this.password, 10);
});

userSchema.methods.validatePassword = async function (
    passwordInputByUser: string
): Promise<boolean> {
    return bcrypt.compare(passwordInputByUser, this.password);
};

userSchema.methods.generateJwt = function (): string {
    const user = this as IUser;

    const payload = {
        sub: user._id,
    };

    const JWT_SECRET: Secret = process.env.JWT_SECRET as Secret;

    const token = jwt.sign(payload, JWT_SECRET, {
        expiresIn: process.env.JWT_EXPIRES_IN as string | number
    } as SignOptions);

    return token;
};


const User = mongoose.model<IUser>("User", userSchema);
export default User;
