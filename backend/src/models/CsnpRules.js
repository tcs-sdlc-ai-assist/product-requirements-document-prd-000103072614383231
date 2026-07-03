import mongoose from 'mongoose';

const { Schema } = mongoose;

const csnpRulesSchema = new Schema(
  {
    conditionCode: {
      type: String,
      required: true,
      index: true,
    },
    icd10Pattern: {
      type: String,
      required: true,
    },
    csnpCategory: {
      type: String,
      required: true,
      enum: ['cardiac', 'diabetes', 'chronic_lung', 'esrd', 'other'],
    },
    priority: {
      type: Number,
      default: 0,
    },
    effectiveDate: {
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

const CsnpRules = mongoose.model('CsnpRules', csnpRulesSchema);

export default CsnpRules;
