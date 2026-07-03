import mongoose from 'mongoose';

const { Schema } = mongoose;

const careTaskSchema = new Schema(
  {
    memberId: {
      type: String,
      required: true,
      index: true,
    },
    carePlanId: {
      type: Schema.Types.ObjectId,
      ref: 'CarePlan',
      index: true,
    },
    title: {
      type: String,
      required: true,
    },
    description: { type: String },
    assignedTo: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
    status: {
      type: String,
      required: true,
      enum: ['open', 'in_progress', 'completed', 'cancelled'],
      default: 'open',
      index: true,
    },
    dueDate: { type: Date },
    completedDate: { type: Date },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = ret._id.toString();
        delete ret._id;
        delete ret.__v;
        if (ret.carePlanId) ret.carePlanId = ret.carePlanId.toString();
        if (ret.assignedTo) ret.assignedTo = ret.assignedTo.toString();
        return ret;
      },
    },
  }
);

const CareTask = mongoose.model('CareTask', careTaskSchema);

export default CareTask;
