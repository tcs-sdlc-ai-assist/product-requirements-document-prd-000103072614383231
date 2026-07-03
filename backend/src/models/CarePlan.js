import mongoose from 'mongoose';

const { Schema } = mongoose;

const carePlanSchema = new Schema(
  {
    memberId: {
      type: String,
      required: true,
      index: true,
    },
    careManagerId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      index: true,
    },
    program: {
      type: String,
      required: true,
    },
    tasks: [
      {
        type: Schema.Types.ObjectId,
        ref: 'CareTask',
      },
    ],
    hraResults: { type: Schema.Types.Mixed },
    status: {
      type: String,
      required: true,
      enum: ['active', 'completed', 'pending'],
      default: 'pending',
      index: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = ret._id.toString();
        delete ret._id;
        delete ret.__v;
        if (ret.careManagerId) ret.careManagerId = ret.careManagerId.toString();
        if (ret.tasks && Array.isArray(ret.tasks)) {
          ret.tasks = ret.tasks.map((t) => (typeof t === 'object' && t._id ? t._id.toString() : String(t)));
        }
        return ret;
      },
    },
  }
);

const CarePlan = mongoose.model('CarePlan', carePlanSchema);

export default CarePlan;
