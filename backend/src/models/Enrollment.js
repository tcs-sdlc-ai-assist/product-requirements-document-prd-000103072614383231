import mongoose from 'mongoose';

const { Schema } = mongoose;

const documentSubSchema = new Schema(
  {
    name: { type: String },
    url: { type: String },
    uploadedAt: { type: Date },
  },
  { _id: false }
);

const historySubSchema = new Schema(
  {
    status: { type: String },
    changedAt: { type: Date },
    changedBy: { type: Schema.Types.ObjectId },
  },
  { _id: false }
);

const enrollmentSchema = new Schema(
  {
    enrollmentId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    memberId: {
      type: String,
      required: true,
      index: true,
    },
    channel: {
      type: String,
      required: true,
      enum: ['portal', 'paper', 'broker', 'provider'],
    },
    status: {
      type: String,
      required: true,
      enum: [
        'draft',
        'submitted',
        'vcc_validated',
        'enriched',
        'cms_submitted',
        'approved',
        'rejected',
      ],
      default: 'draft',
      index: true,
    },
    effectiveDate: { type: Date },
    retroDate: { type: Date },
    vccStatus: { type: String },
    icoeData: { type: Schema.Types.Mixed },
    cmsSubmissionDate: { type: Date },
    trrStatus: { type: String },
    documents: [documentSubSchema],
    history: [historySubSchema],
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = ret._id.toString();
        delete ret._id;
        delete ret.__v;
        if (ret.history && Array.isArray(ret.history)) {
          ret.history = ret.history.map((h) => ({
            ...h,
            changedBy: h.changedBy ? h.changedBy.toString() : h.changedBy,
          }));
        }
        return ret;
      },
    },
  }
);

// Compound index for queries filtering by member + status
enrollmentSchema.index({ memberId: 1, status: 1 });

const Enrollment = mongoose.model('Enrollment', enrollmentSchema);

export default Enrollment;
