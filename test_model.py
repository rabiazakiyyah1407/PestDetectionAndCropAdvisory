import tensorflow as tf
import numpy as np
from tensorflow.keras.preprocessing import image

# Load your trained model
model = tf.keras.models.load_model('best_model.h5')

# Path to your test image
img_path = 'dataset/val/early_blight/e2edea17-f5cf-4496-8cce-7e421375c452___RS_Erly.B 7666_final_masked.jpg'  # change this path

# Load and preprocess image
img = image.load_img(img_path, target_size=(224, 224))
img_array = image.img_to_array(img) / 255.0
img_array = np.expand_dims(img_array, axis=0)  # make batch of 1

# Predict
pred = model.predict(img_array)
class_names = ['early_blight', 'healthy', 'leaf_mold']  # your classes
predicted_class = class_names[np.argmax(pred)]

print(f"Predicted class: {predicted_class}")
