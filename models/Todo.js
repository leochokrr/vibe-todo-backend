const mongoose = require('mongoose');

/**
 * Todo 스키마 정의
 * 
 * @typedef {Object} TodoSchema
 * @property {String} title - 할일 제목 (필수)
 * @property {String} description - 할일 설명 (선택)
 * @property {Boolean} completed - 완료 여부 (기본값: false)
 * @property {Date} createdAt - 생성 시간 (자동 생성)
 * @property {Date} updatedAt - 수정 시간 (자동 업데이트)
 */

const todoSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, '할일 제목은 필수입니다.'],
      trim: true,
      maxlength: [200, '제목은 200자 이하여야 합니다.'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [1000, '설명은 1000자 이하여야 합니다.'],
      default: '',
    },
    completed: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true, // createdAt, updatedAt 자동 생성
    collection: 'todos', // 컬렉션 이름 명시
  }
);

// 인덱스 설정
todoSchema.index({ createdAt: -1 }); // 생성 시간 역순 인덱스
todoSchema.index({ completed: 1 }); // 완료 여부 인덱스
todoSchema.index({ title: 'text' }); // 제목 텍스트 검색 인덱스

// 인스턴스 메서드
todoSchema.methods.toJSON = function () {
  const todo = this.toObject();
  return todo;
};

// 정적 메서드
todoSchema.statics.findByTitle = function (title) {
  return this.find({ title: new RegExp(title, 'i') });
};

todoSchema.statics.findCompleted = function () {
  return this.find({ completed: true });
};

todoSchema.statics.findIncomplete = function () {
  return this.find({ completed: false });
};

const Todo = mongoose.model('Todo', todoSchema);

module.exports = Todo;

