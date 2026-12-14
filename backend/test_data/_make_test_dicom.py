import os
from pydicom.dataset import Dataset, FileDataset
from pydicom.uid import generate_uid, ExplicitVRLittleEndian
import datetime

out = r"D:\Radiology software\radiology-platform\backend\test_data\test_ct.dcm"

file_meta = Dataset()
file_meta.MediaStorageSOPClassUID = "1.2.840.10008.5.1.4.1.1.2"  # CT Image Storage
file_meta.MediaStorageSOPInstanceUID = generate_uid()
file_meta.TransferSyntaxUID = ExplicitVRLittleEndian

ds = FileDataset(out, {}, file_meta=file_meta, preamble=b"\0" * 128)

ds.PatientName = "Test^Patient"
ds.PatientID = "TEST-0001"
ds.PatientBirthDate = "19800101"
ds.PatientSex = "M"

ds.StudyInstanceUID = generate_uid()
ds.SeriesInstanceUID = generate_uid()
ds.SOPInstanceUID = ds.file_meta.MediaStorageSOPInstanceUID
ds.SOPClassUID = ds.file_meta.MediaStorageSOPClassUID

ds.StudyDate = datetime.datetime.now().strftime("%Y%m%d")
ds.StudyTime = datetime.datetime.now().strftime("%H%M%S")
ds.AccessionNumber = "TEMP-100"
ds.Modality = "CT"
ds.BodyPartExamined = "CHEST"
ds.StudyDescription = "Test CT Chest"

ds.Rows = 8
ds.Columns = 8
ds.BitsAllocated = 16
ds.BitsStored = 16
ds.HighBit = 15
ds.PixelRepresentation = 0
ds.SamplesPerPixel = 1
ds.PhotometricInterpretation = "MONOCHROME2"
ds.PixelData = (b"\x00" * (8 * 8 * 2))

ds.save_as(out, enforce_file_format=True)
print("Wrote:", out)
print("StudyInstanceUID:", ds.StudyInstanceUID)
