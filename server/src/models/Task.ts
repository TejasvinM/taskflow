import { Schema, Types, model, type HydratedDocument, type InferSchemaType } from 'mongoose';

export const TASK_STATUSES = ['todo', 'in_progress', 'done'] as const;
export const TASK_PRIORITIES = ['low', 'medium', 'high'] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];
export type TaskPriority = (typeof TASK_PRIORITIES)[number];

const taskSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true, minlength: 1, maxlength: 120 },
    description: { type: String, trim: true, maxlength: 2000, default: '' },
    status: { type: String, enum: TASK_STATUSES, default: 'todo' },
    priority: { type: String, enum: TASK_PRIORITIES, default: 'medium' },
    dueDate: { type: Date, default: null },
    tags: {
      type: [{ type: String, trim: true, maxlength: 20 }],
      default: [],
      validate: { validator: (v: string[]) => v.length <= 5, message: 'At most 5 tags' },
    },
    order: { type: Number, default: 0 },
    completedAt: { type: Date, default: null },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret: Record<string, unknown>) {
        ret.id = String(ret._id);
        ret.userId = String(ret.userId);
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  },
);

taskSchema.index({ userId: 1, status: 1, order: 1 });
taskSchema.index({ userId: 1, dueDate: 1 });

/** Keep `completedAt` in sync with `status`. */
taskSchema.pre('save', function syncCompletedAt(next) {
  if (this.isModified('status') || this.isNew) {
    if (this.status === 'done') {
      if (!this.completedAt) this.completedAt = new Date();
    } else {
      this.completedAt = null;
    }
  }
  next();
});

export type Task = InferSchemaType<typeof taskSchema>;
export type TaskDocument = HydratedDocument<Task>;
export const TaskModel = model('Task', taskSchema);

export const toObjectId = (id: string) => new Types.ObjectId(id);
