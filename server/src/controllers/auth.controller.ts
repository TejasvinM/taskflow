import type { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { UserModel } from '../models/User';
import { AppError } from '../utils/AppError';
import { clearAuthCookie, setAuthCookie } from '../utils/jwt';
import { getUserId } from '../middleware/auth';
import type { LoginInput, RegisterInput, UpdateMeInput } from '../validators/auth.validators';

const SALT_ROUNDS = 10;

export async function register(req: Request, res: Response) {
  const { name, email, password } = req.body as RegisterInput;

  if (await UserModel.exists({ email })) {
    throw AppError.conflict('An account with this email already exists');
  }

  const hash = await bcrypt.hash(password, SALT_ROUNDS);
  const user = await UserModel.create({ name, email, password: hash });

  setAuthCookie(res, user.id);
  res.status(201).json({ user });
}

export async function login(req: Request, res: Response) {
  const { email, password } = req.body as LoginInput;

  const user = await UserModel.findOne({ email }).select('+password');
  const ok = user ? await bcrypt.compare(password, user.password) : false;
  if (!user || !ok) throw AppError.unauthorized('Invalid email or password');

  setAuthCookie(res, user.id);
  res.json({ user });
}

export async function logout(_req: Request, res: Response) {
  clearAuthCookie(res);
  res.json({ ok: true });
}

export async function me(req: Request, res: Response) {
  const user = await UserModel.findById(getUserId(req));
  if (!user) throw AppError.unauthorized();
  res.json({ user });
}

export async function updateMe(req: Request, res: Response) {
  const updates = req.body as UpdateMeInput;
  const user = await UserModel.findByIdAndUpdate(getUserId(req), updates, {
    new: true,
    runValidators: true,
  });
  if (!user) throw AppError.unauthorized();
  res.json({ user });
}
