import { answersSchema, contactSchema, questions } from '@/lib/cards';
import { flowerNames, selectFlower } from '@/lib/flower-selection';
import { z } from 'zod';

export const bloomSignupSchema = contactSchema.extend({ answers: answersSchema });
export const bloomReceiptSchema = z.uuid();

export function bloomSignupPayload(input: unknown) {
  const { name, phone, answers } = bloomSignupSchema.parse(input);
  return {
    _name: name,
    _phone: phone.replace(/[ ()-]/g, ''),
    _flower: flowerNames[selectFlower(answers)],
    _answers: Object.fromEntries(questions.map((question, index) => [
      question.title, question.options[answers[index] ?? -1],
    ])),
  };
}