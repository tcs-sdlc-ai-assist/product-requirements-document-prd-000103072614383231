import mongoose from 'mongoose';

const { Schema } = mongoose;

const eligibilitySchema = new Schema(
  {
    memberId: {
      type: String,
      required: true,
      index: true,
    },
    icd10Codes: {
      type: [String],
      default: [],
    },
    csnpCategory: {
      type: String,
      enum: ['cardiac', 'diabetes', 'chronic_lung', 'esrd', 'other'],
    },
    status: {
      type: String,
      required: true,
      enum: ['valid', 'expired', 'pending_reverification', 'invalid'],
      default: 'pending_reverification',
      index: true,
    },
    effectiveDate: {
      type: Date,
    },
    retroDate: {
      type: Date,
    },
    reverificationDueDate: {
      type: Date,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = ret._id.toString();
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  },
);

// Compound index for efficient queries filtering by member + status
eligibilitySchema.index({ memberId: 1, status: 1 });

const Eligibility = mongoose.model('Eligibility', eligibilitySchema);

export default Eligibility;
